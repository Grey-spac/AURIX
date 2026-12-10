-- Remove optional full date-of-birth storage from customer profiles.
-- AURIX should use data-minimising age eligibility controls instead of retaining full DOB.

begin;

alter table if exists public.profiles
  drop column if exists date_of_birth;

commit;
