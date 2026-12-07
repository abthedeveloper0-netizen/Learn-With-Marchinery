-- ============================================================================
-- Only create public.profiles after email confirmation
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Do not create a profile/account record until the email is confirmed
  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.profiles (
    id,
    full_name,
    avatar_url,
    role,
    gender,
    institution,
    department,
    level,
    whatsapp_number,
    phone_number
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when lower(coalesce(new.email, '')) = 'abthedeveloper0@gmail.com' then 'developer'
      else 'student'
    end,
    coalesce(new.raw_user_meta_data ->> 'gender', ''),
    coalesce(new.raw_user_meta_data ->> 'institution', ''),
    coalesce(new.raw_user_meta_data ->> 'department', ''),
    coalesce(new.raw_user_meta_data ->> 'level', ''),
    coalesce(new.raw_user_meta_data ->> 'whatsapp_number', ''),
    coalesce(new.raw_user_meta_data ->> 'phone_number', '')
  )
  on conflict (id) do update set
    full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
    gender = coalesce(nullif(excluded.gender, ''), public.profiles.gender),
    institution = coalesce(nullif(excluded.institution, ''), public.profiles.institution),
    department = coalesce(nullif(excluded.department, ''), public.profiles.department),
    level = coalesce(nullif(excluded.level, ''), public.profiles.level),
    whatsapp_number = coalesce(nullif(excluded.whatsapp_number, ''), public.profiles.whatsapp_number),
    phone_number = coalesce(nullif(excluded.phone_number, ''), public.profiles.phone_number);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email_confirmed_at on auth.users
  for each row execute procedure public.handle_new_user();
