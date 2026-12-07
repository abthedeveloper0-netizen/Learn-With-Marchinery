-- ============================================================================
-- Seed the 27 Reference Courses from Learn With Marchinery
-- Safe to re-run: uses ON CONFLICT (slug) DO NOTHING so existing courses
-- and instructor edits are preserved.
-- ============================================================================

insert into public.courses (
  slug,
  course_code,
  title,
  subtitle,
  description,
  category,
  level,
  is_published,
  sort_order
)
values
  -- Mathematics (MTS)
  ('mts-101', 'MTS 101', 'Introductory Mathematics I', 'Foundational university algebra, trigonometry, and number systems.', 'Structured video lessons, worked past questions, and timed CBT practice for MTS 101.', 'Mathematics', '100 Level', true, 1),
  ('mts-102', 'MTS 102', 'Introductory Mathematics II', 'Differential and integral calculus for science and engineering students.', 'Step-by-step calculus explanations, past questions, and mock exams for MTS 102.', 'Mathematics', '100 Level', true, 2),
  ('mts-103-104', 'MTS 103/104', 'Introductory Mathematics III/IV', 'Vectors, coordinate geometry, matrices, and complex numbers.', 'Clear problem-solving walkthroughs and exam-focused drills for MTS 103/104.', 'Mathematics', '100 Level', true, 3),
  ('mts-201', 'MTS 201', 'Mathematical Method', 'Multivariable calculus, differential equations, and series solutions.', 'Master core mathematical methods with worked examples and timed mock tests.', 'Mathematics', '200 Level', true, 4),
  ('mts-202', 'MTS 202', 'Numerical Analysis', 'Root-finding, interpolation, numerical differentiation, and integration.', 'Practical numerical computation methods with step-by-step exam solutions.', 'Mathematics', '200 Level', true, 5),
  ('mts-315', 'MTS 315', 'Engineering Mathematics I', 'Laplace transforms, Fourier series, and partial differential equations.', 'Advanced engineering mathematics broken down into clear, exam-ready steps.', 'Mathematics', '300 Level', true, 6),
  ('mts-316', 'MTS 316', 'Engineering Mathematics II', 'Complex analysis, vector calculus, and boundary value problems.', 'Guided tutorials and past-question practice for MTS 316.', 'Mathematics', '300 Level', true, 7),

  -- Mechanical Engineering (MEE)
  ('mee-101', 'MEE 101', 'Introduction to Engineering Drawing', 'Orthographic projection, isometric drawing, and engineering standards.', 'Visual step-by-step drawing tutorials and practice sheets for MEE 101.', 'Mechanical Engineering', '100 Level', true, 8),
  ('mee-102', 'MEE 102', 'Engineering Workshop Practice', 'Workshop safety, hand tools, machining, and fabrication fundamentals.', 'Core workshop principles, measurement techniques, and past-question prep.', 'Mechanical Engineering', '100 Level', true, 9),
  ('mee-201', 'MEE 201', 'Manufacturing Technology I', 'Casting, forming, welding, and material removal processes.', 'Comprehensive manufacturing process explanations and exam revision.', 'Mechanical Engineering', '200 Level', true, 10),
  ('mee-202', 'MEE 202', 'Engineering Drawing II', 'Sectional views, assembly drawings, tolerances, and fits.', 'Intermediate engineering drawing techniques with worked examples.', 'Mechanical Engineering', '200 Level', true, 11),
  ('mee-206', 'MEE 206', 'Basic Engineering Thermodynamics', 'Laws of thermodynamics, pure substances, and thermodynamic cycles.', 'Clear derivations, steam-table practice, and solved thermodynamics problems.', 'Mechanical Engineering', '200 Level', true, 12),
  ('mee-207', 'MEE 207', 'Applied Mechanics', 'Statics, dynamics, equilibrium, friction, and rigid-body motion.', 'Free-body diagrams and systematic mechanics problem solving.', 'Mechanical Engineering', '200 Level', true, 13),
  ('mee-303', 'MEE 303', 'Theory of Machine', 'Kinematics, mechanisms, gears, cams, and balancing of machinery.', 'Analytical and graphical methods for mechanisms and machine dynamics.', 'Mechanical Engineering', '300 Level', true, 14),

  -- Agricultural, Civil & Materials Engineering (AGE, CVE, MME)
  ('age-204', 'AGE 204', 'Applied Fluid Mechanics', 'Fluid statics, Bernoulli equation, pipe flow, and open-channel basics.', 'Step-by-step fluid mechanics concepts and worked past questions.', 'Agricultural Engineering', '200 Level', true, 15),
  ('cve-202', 'CVE 202', 'Strength of Materials I', 'Stress, strain, bending moments, shear force, and torsion.', 'Master shear force and bending moment diagrams with clear worked examples.', 'Civil Engineering', '200 Level', true, 16),
  ('mme-201', 'MME 201', 'Science of Materials', 'Crystal structures, phase diagrams, mechanical properties, and alloys.', 'Structured materials science lessons and exam-oriented revision.', 'Materials Engineering', '200 Level', true, 17),

  -- Electrical & Electronics Engineering (EEE)
  ('eee-201', 'EEE 201', 'Electrical Engineering I', 'DC/AC circuit analysis, network theorems, and phasor diagrams.', 'Circuit analysis made simple with worked examples and CBT practice.', 'Electrical Engineering', '200 Level', true, 18),
  ('eee-202', 'EEE 202', 'Fundamental of Electronics', 'Semiconductors, diodes, BJT/FET amplifiers, and basic logic.', 'Clear electronics fundamentals, biasing calculations, and past questions.', 'Electrical Engineering', '200 Level', true, 19),
  ('eee-305', 'EEE 305', 'Electrical Machine I', 'Transformers, DC machines, and electromechanical energy conversion.', 'In-depth electrical machine principles, equivalent circuits, and problem sets.', 'Electrical Engineering', '300 Level', true, 20),
  ('eee-307', 'EEE 307', 'Electrical Machine I', 'Electromechanical energy conversion, transformers, and DC machines.', 'Focused tutorials and worked solutions for EEE 307.', 'Electrical Engineering', '300 Level', true, 21),
  ('eee-351', 'EEE 351', 'Electrical Machine I', 'Transformers, rotating electrical machines, and performance analysis.', 'Structured lessons and past-question drills for EEE 351.', 'Electrical Engineering', '300 Level', true, 22),

  -- Chemistry (CHE)
  ('che-101', 'CHE 101', 'General Chemistry I', 'Atomic structure, bonding, stoichiometry, and chemical equilibria.', 'Foundational general chemistry with worked calculations and mock quizzes.', 'Chemistry', '100 Level', true, 23),
  ('che-102', 'CHE 102', 'General Chemistry II', 'Thermochemistry, kinetics, electrochemistry, and organic intro.', 'Clear explanations of reaction rates, equilibrium, and organic fundamentals.', 'Chemistry', '100 Level', true, 24),
  ('che-205', 'CHE 205', 'Physical Chemistry I', 'Chemical thermodynamics, phase equilibria, and electrochemistry.', 'Step-by-step physical chemistry derivations and exam problem solving.', 'Chemistry', '200 Level', true, 25),

  -- Physics (PHY)
  ('phy-101', 'PHY 101', 'General Physics I', 'Mechanics, waves, heat, and properties of matter.', 'Core physics principles, formula breakdowns, and timed CBT practice.', 'Physics', '100 Level', true, 26),
  ('phy-102', 'PHY 102', 'General Physics II', 'Electricity, magnetism, optics, and modern physics fundamentals.', 'Visual explanations and worked past questions for PHY 102.', 'Physics', '100 Level', true, 27)
on conflict (slug) do nothing;
