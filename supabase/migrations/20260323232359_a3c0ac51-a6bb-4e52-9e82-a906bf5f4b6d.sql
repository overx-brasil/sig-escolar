
-- Insert missing subjects (Educação Infantil, Língua Inglesa) if they don't exist
INSERT INTO public.subjects (name, is_active, bncc_skills)
VALUES 
  ('Educação Infantil', true, ARRAY['EI03CG05','EI03ET01','EI03ET02','EI03ET04','EI03ET05']),
  ('Língua Inglesa', true, ARRAY['EF09LI01','EF09LI08'])
ON CONFLICT DO NOTHING;

-- Update existing subjects with BNCC skills
UPDATE public.subjects SET bncc_skills = ARRAY['EF15AR05','EF15AR10','EF15AR24','EF15AR26','EF69AR02','EF69AR06','EF69AR35']
WHERE LOWER(name) = 'arte' OR LOWER(name) = 'artes';

UPDATE public.subjects SET bncc_skills = ARRAY['EF02CI01','EF02CI02','EF02CI04','EF07CI01','EF07CI06','EF07CI11']
WHERE LOWER(name) = 'ciências' OR LOWER(name) = 'ciencias';

UPDATE public.subjects SET bncc_skills = ARRAY['EF35EF08','EF67EF01','EF67EF02']
WHERE LOWER(name) = 'educação física' OR LOWER(name) = 'educacao fisica';

UPDATE public.subjects SET bncc_skills = ARRAY['EF07ER05','EF08ER01','EF08ER07']
WHERE LOWER(name) = 'ensino religioso';

UPDATE public.subjects SET bncc_skills = ARRAY['EF02GE09','EF03GE08','EF05GE05','EF05GE06','EF05GE09','EF06GE13','EF07GE08','EF08GE13','EF09GE11']
WHERE LOWER(name) = 'geografia';

UPDATE public.subjects SET bncc_skills = ARRAY['EF01HI05','EF02HI09','EF03HI09','EF03HI11','EF04HI08','EF05HI04','EF06HI01','EF07HI01','EF09HI25','EF09HI33']
WHERE LOWER(name) = 'história' OR LOWER(name) = 'historia';

UPDATE public.subjects SET bncc_skills = ARRAY['EF09LI01','EF09LI08']
WHERE LOWER(name) = 'língua inglesa' OR LOWER(name) = 'lingua inglesa' OR LOWER(name) = 'inglês' OR LOWER(name) = 'ingles';

UPDATE public.subjects SET bncc_skills = ARRAY['EF01LP20','EF12LP02','EF12LP08','EF15LP06','EF15LP07','EF15LP08','EF15LP09','EF02LP13','EF03LP11','EF03LP26','EF35LP04','EF35LP09','EF35LP15','EF04LP20','EF05LP05','EF06LP08','EF06LP12','EF69LP15','EF69LP38','EF69LP18','EF69LP36','EF07LP14','EF08LP14','EF89LP02','EF89LP04','EF09LP03']
WHERE LOWER(name) = 'língua portuguesa' OR LOWER(name) = 'lingua portuguesa' OR LOWER(name) = 'português' OR LOWER(name) = 'portugues';

UPDATE public.subjects SET bncc_skills = ARRAY['EF01MA01','EF01MA09','EF02MA02','EF02MA07','EF02MA08','EF02MA12','EF02MA22','EF02MA23','EF03MA03','EF03MA05','EF03MA06','EF03MA12','EF03MA16','EF03MA17','EF03MA28','EF04MA03','EF04MA05','EF04MA08','EF04MA11','EF04MA20','EF04MA27','EF04MA28','EF05MA01','EF05MA02','EF05MA08','EF05MA19','EF05MA22','EF05MA25','EF06MA04','EF06MA23','EF07MA05','EF07MA06','EF07MA07','EF07MA13','EF07MA14','EF07MA37','EF08MA03','EF08MA04','EF08MA06','EF08MA09','EF08MA10','EF08MA11','EF09MA03','EF09MA04','EF09MA05']
WHERE LOWER(name) = 'matemática' OR LOWER(name) = 'matematica';

UPDATE public.subjects SET bncc_skills = ARRAY['EI03CG05','EI03ET01','EI03ET02','EI03ET04','EI03ET05']
WHERE LOWER(name) = 'educação infantil' OR LOWER(name) = 'educacao infantil';
