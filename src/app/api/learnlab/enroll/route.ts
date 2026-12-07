import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendLearnLabEnrollmentEmail } from "@/lib/email/resend";

interface EnrollPayload {
  bundleId?: string;
  fullName: string;
  gender: string;
  institution: string;
  department: string;
  level: string;
  whatsappNumber: string;
  email: string;
  phoneNumber: string;
  lessonMode: "Physical" | "Online" | "Both";
  tutorialFormat: "Physical" | "Online";
  attendedBefore: boolean;
  referralSource: string;
  selectedCourses: string[];
  otherCourses: string;
  expectation: string;
  paymentStatus: "Paid" | "Yet to Pay";
  paymentReceiptUrl: string | null;
  paymentReference: string;
  additionalInfo: string;
  agreedTerms: boolean;
  confirmedAccuracy: boolean;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, error: "You must be signed in to register for LearnLab." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as EnrollPayload;

    if (!body.agreedTerms || !body.confirmedAccuracy) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "You must agree to the LearnLab Terms & Agreement and confirm your details.",
        },
        { status: 400 }
      );
    }

    if (
      body.paymentStatus === "Paid" &&
      !body.paymentReceiptUrl &&
      !body.paymentReference?.trim()
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Please upload your payment receipt or enter a payment reference.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // 1. Resolve target LearnLab bundle
    let bundleQuery = admin
      .from("learnlab_bundles")
      .select("*")
      .eq("is_active", true);

    if (body.bundleId) {
      bundleQuery = bundleQuery.eq("id", body.bundleId);
    } else {
      bundleQuery = bundleQuery.order("sort_order", { ascending: true }).limit(1);
    }

    const { data: bundle, error: bundleError } = await bundleQuery.maybeSingle();

    if (bundleError || !bundle) {
      return NextResponse.json(
        { ok: false, error: "Selected LearnLab bundle is not available." },
        { status: 404 }
      );
    }

    // 2. Check if user was previously removed for violating the LearnLab agreement
    const { data: existingBundleEnrollment } = await admin
      .from("learnlab_bundle_enrollments")
      .select("id, status, removal_reason")
      .eq("bundle_id", bundle.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingBundleEnrollment?.status === "removed") {
      const reasonSuffix = existingBundleEnrollment.removal_reason
        ? ` Reason: ${existingBundleEnrollment.removal_reason}`
        : "";
      return NextResponse.json(
        {
          ok: false,
          error: `Your LearnLab access was removed for violating the LearnLab agreement.${reasonSuffix}`,
        },
        { status: 403 }
      );
    }

    // 3. Update profile academic & contact details
    await admin
      .from("profiles")
      .update({
        full_name: body.fullName.trim(),
        gender: body.gender.trim(),
        institution: body.institution.trim(),
        department: body.department.trim(),
        level: body.level.trim(),
        whatsapp_number: body.whatsappNumber.trim(),
        phone_number: body.phoneNumber.trim(),
      })
      .eq("id", user.id);

    // 4. Fetch courses in this bundle
    const { data: bundleCourses } = await admin
      .from("learnlab_bundle_courses")
      .select("course_id, courses(course_code)")
      .eq("bundle_id", bundle.id);

    const bundleCourseIds = (bundleCourses ?? []).map(
      (row: { course_id: string }) => row.course_id
    );

    const isPaid = body.paymentStatus === "Paid";

    // 5. Record registration
    const { data: registration, error: regError } = await admin
      .from("learnlab_registrations")
      .insert({
        user_id: user.id,
        bundle_id: bundle.id,
        full_name: body.fullName.trim(),
        gender: body.gender.trim(),
        institution: body.institution.trim(),
        department: body.department.trim(),
        level: body.level.trim(),
        whatsapp_number: body.whatsappNumber.trim(),
        email: (body.email || user.email || "").trim(),
        phone_number: body.phoneNumber.trim(),
        lesson_mode: body.lessonMode,
        tutorial_format: body.tutorialFormat,
        attended_before: Boolean(body.attendedBefore),
        referral_source: body.referralSource,
        selected_courses: body.selectedCourses ?? [],
        other_courses: body.otherCourses?.trim() ?? "",
        expectation: body.expectation.trim(),
        payment_status: body.paymentStatus,
        payment_receipt_url: body.paymentReceiptUrl,
        payment_reference: body.paymentReference?.trim() ?? "",
        additional_info: body.additionalInfo?.trim() ?? "",
        agreed_terms: true,
        confirmed_accuracy: true,
        status: isPaid ? "approved" : "pending",
      })
      .select("id")
      .single();

    if (regError || !registration) {
      return NextResponse.json(
        {
          ok: false,
          error: regError?.message ?? "Failed to save LearnLab registration.",
        },
        { status: 500 }
      );
    }

    // 6. Open enrollment: anyone who pays is immediately enrolled in the bundle & all its courses
    if (isPaid) {
      const { error: enrollError } = await admin
        .from("learnlab_bundle_enrollments")
        .upsert(
          {
            bundle_id: bundle.id,
            user_id: user.id,
            status: "active",
            registration_id: registration.id,
            removal_reason: "",
            removed_by: null,
            removed_at: null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "bundle_id,user_id" }
        );

      if (enrollError) {
        return NextResponse.json(
          { ok: false, error: enrollError.message },
          { status: 500 }
        );
      }

      if (bundleCourseIds.length > 0) {
        const rows = bundleCourseIds.map((courseId) => ({
          course_id: courseId,
          user_id: user.id,
          status: "active" as const,
          granted_by: null,
        }));

        await admin
          .from("course_enrollments")
          .upsert(rows, { onConflict: "course_id,user_id" });
      }

      const recipientEmail = (body.email || user.email || "").trim();
      if (recipientEmail) {
        await sendLearnLabEnrollmentEmail({
          to: recipientEmail,
          fullName: body.fullName,
          bundleTitle: bundle.title,
          courseCount: bundleCourseIds.length,
          registrationId: registration.id,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      enrolled: isPaid,
      bundleTitle: bundle.title,
      courseCount: bundleCourseIds.length,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to process LearnLab enrollment right now." },
      { status: 500 }
    );
  }
}
