
-- For each duplicated subject name, keep the one with the smallest UUID and migrate FKs

-- Update lesson_plans references
UPDATE public.lesson_plans SET subject_id = '43c7fe6a-b462-4a24-90f1-ca44a1d0a3bc' WHERE subject_id = '915b4a69-0e68-4852-9767-f36c7ece9be7';
UPDATE public.lesson_plans SET subject_id = '6c574539-55fa-45bc-be96-d423489db25c' WHERE subject_id = 'f2b62736-60e2-480b-a77d-e1b32c1ed189';
UPDATE public.lesson_plans SET subject_id = '3b0f8779-5015-4d05-8d19-204af353aac9' WHERE subject_id = '6ce929c6-18a3-48df-b774-4033a0d6039e';
UPDATE public.lesson_plans SET subject_id = 'a7b7f347-4477-46b7-8841-d514bf9c5358' WHERE subject_id = 'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72';
UPDATE public.lesson_plans SET subject_id = '162cede5-ef0a-433d-be00-5f999549a4a1' WHERE subject_id = '2a4442a5-e98f-41cd-95ac-222beec6a4b7';
UPDATE public.lesson_plans SET subject_id = '008618a0-659c-4d32-b91d-caad047e89ca' WHERE subject_id = '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398';
UPDATE public.lesson_plans SET subject_id = '000d637a-30bd-4f41-8235-f37293946fb4' WHERE subject_id = 'ec1fbdd5-3ff0-4bba-84de-0abb8e464017';

-- Update attendance references
UPDATE public.attendance SET subject_id = '43c7fe6a-b462-4a24-90f1-ca44a1d0a3bc' WHERE subject_id = '915b4a69-0e68-4852-9767-f36c7ece9be7';
UPDATE public.attendance SET subject_id = '6c574539-55fa-45bc-be96-d423489db25c' WHERE subject_id = 'f2b62736-60e2-480b-a77d-e1b32c1ed189';
UPDATE public.attendance SET subject_id = '3b0f8779-5015-4d05-8d19-204af353aac9' WHERE subject_id = '6ce929c6-18a3-48df-b774-4033a0d6039e';
UPDATE public.attendance SET subject_id = 'a7b7f347-4477-46b7-8841-d514bf9c5358' WHERE subject_id = 'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72';
UPDATE public.attendance SET subject_id = '162cede5-ef0a-433d-be00-5f999549a4a1' WHERE subject_id = '2a4442a5-e98f-41cd-95ac-222beec6a4b7';
UPDATE public.attendance SET subject_id = '008618a0-659c-4d32-b91d-caad047e89ca' WHERE subject_id = '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398';
UPDATE public.attendance SET subject_id = '000d637a-30bd-4f41-8235-f37293946fb4' WHERE subject_id = 'ec1fbdd5-3ff0-4bba-84de-0abb8e464017';

-- Update class_schedule references
UPDATE public.class_schedule SET subject_id = '43c7fe6a-b462-4a24-90f1-ca44a1d0a3bc' WHERE subject_id = '915b4a69-0e68-4852-9767-f36c7ece9be7';
UPDATE public.class_schedule SET subject_id = '6c574539-55fa-45bc-be96-d423489db25c' WHERE subject_id = 'f2b62736-60e2-480b-a77d-e1b32c1ed189';
UPDATE public.class_schedule SET subject_id = '3b0f8779-5015-4d05-8d19-204af353aac9' WHERE subject_id = '6ce929c6-18a3-48df-b774-4033a0d6039e';
UPDATE public.class_schedule SET subject_id = 'a7b7f347-4477-46b7-8841-d514bf9c5358' WHERE subject_id = 'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72';
UPDATE public.class_schedule SET subject_id = '162cede5-ef0a-433d-be00-5f999549a4a1' WHERE subject_id = '2a4442a5-e98f-41cd-95ac-222beec6a4b7';
UPDATE public.class_schedule SET subject_id = '008618a0-659c-4d32-b91d-caad047e89ca' WHERE subject_id = '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398';
UPDATE public.class_schedule SET subject_id = '000d637a-30bd-4f41-8235-f37293946fb4' WHERE subject_id = 'ec1fbdd5-3ff0-4bba-84de-0abb8e464017';

-- Update assessments references
UPDATE public.assessments SET subject_id = '43c7fe6a-b462-4a24-90f1-ca44a1d0a3bc' WHERE subject_id = '915b4a69-0e68-4852-9767-f36c7ece9be7';
UPDATE public.assessments SET subject_id = '6c574539-55fa-45bc-be96-d423489db25c' WHERE subject_id = 'f2b62736-60e2-480b-a77d-e1b32c1ed189';
UPDATE public.assessments SET subject_id = '3b0f8779-5015-4d05-8d19-204af353aac9' WHERE subject_id = '6ce929c6-18a3-48df-b774-4033a0d6039e';
UPDATE public.assessments SET subject_id = 'a7b7f347-4477-46b7-8841-d514bf9c5358' WHERE subject_id = 'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72';
UPDATE public.assessments SET subject_id = '162cede5-ef0a-433d-be00-5f999549a4a1' WHERE subject_id = '2a4442a5-e98f-41cd-95ac-222beec6a4b7';
UPDATE public.assessments SET subject_id = '008618a0-659c-4d32-b91d-caad047e89ca' WHERE subject_id = '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398';
UPDATE public.assessments SET subject_id = '000d637a-30bd-4f41-8235-f37293946fb4' WHERE subject_id = 'ec1fbdd5-3ff0-4bba-84de-0abb8e464017';

-- Deactivate duplicate subjects
UPDATE public.subjects SET is_active = false WHERE id IN (
  '915b4a69-0e68-4852-9767-f36c7ece9be7',
  'f2b62736-60e2-480b-a77d-e1b32c1ed189',
  '6ce929c6-18a3-48df-b774-4033a0d6039e',
  'e6452f2c-ea08-4cbb-b4b1-b3c4c96bdd72',
  '2a4442a5-e98f-41cd-95ac-222beec6a4b7',
  '8700b57b-b7b9-4cb9-bb82-7eecd2bc8398',
  'ec1fbdd5-3ff0-4bba-84de-0abb8e464017'
);
