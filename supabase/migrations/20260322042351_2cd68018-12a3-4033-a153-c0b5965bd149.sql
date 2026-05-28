
-- BLOCO 1 SEED COMPLETO (tudo em uma transação)

-- ESCOLAS
INSERT INTO public.schools (id, name, code_inep, address, city, state, cep, principal_name, max_students, shifts, modalities, is_active)
VALUES
  ('a1b2c3d4-0001-4000-8000-000000000001','E.M.E.F. Padre Cícero','23120001','Rua São José, 150','Santa Quitéria','CE','62140-000','Maria das Graças',450,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true),
  ('a1b2c3d4-0002-4000-8000-000000000002','E.M.E.I. Vovó Donana','23120002','Rua Cel. Antônio, 80','Santa Quitéria','CE','62140-000','Francisca Moreira',200,ARRAY['Matutino','Vespertino'],ARRAY['Educação Infantil'],true),
  ('a1b2c3d4-0003-4000-8000-000000000003','E.M.E.F. Raimundo Nonato','23120003','Av. Monsenhor Tabosa, 320','Santa Quitéria','CE','62140-000','José Airton',380,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true),
  ('a1b2c3d4-0004-4000-8000-000000000004','E.M.E.F. Ana Nery','23120004','Rua Joaquim Távora, 45','Santa Quitéria','CE','62140-000','Antônia Ferreira',320,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true),
  ('a1b2c3d4-0005-4000-8000-000000000005','E.M.E.F. Paulo Freire','23120005','Rua Projetada, 200','Santa Quitéria','CE','62140-000','Lúcia Helena',400,ARRAY['Matutino','Vespertino','Noturno'],ARRAY['Ensino Fundamental','EJA'],true),
  ('a1b2c3d4-0006-4000-8000-000000000006','E.M.E.I. Chapeuzinho Vermelho','23120006','Trav. do Açude, 12','Santa Quitéria','CE','62140-000','Sandra Maia',180,ARRAY['Matutino','Vespertino'],ARRAY['Educação Infantil'],true),
  ('a1b2c3d4-0007-4000-8000-000000000007','E.M.E.F. Anísio Teixeira','23120007','Rua da Esperança, 500','Santa Quitéria','CE','62140-000','Raimunda Nonata',350,ARRAY['Matutino','Vespertino'],ARRAY['Ensino Fundamental'],true)
ON CONFLICT (id) DO NOTHING;

-- TURMAS
INSERT INTO public.classes (id, name, grade, education_level, shift, school_id, academic_year, max_students, room)
VALUES
  ('c1a55000-0001-4000-8000-000000000001','1º A','1º Ano','Fund. 1','Matutino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,25,'Sala 01'),
  ('c1a55000-0002-4000-8000-000000000002','2º A','2º Ano','Fund. 1','Matutino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,25,'Sala 02'),
  ('c1a55000-0003-4000-8000-000000000003','3º A','3º Ano','Fund. 1','Matutino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,25,'Sala 03'),
  ('c1a55000-0004-4000-8000-000000000004','Pré-II A','Pré-II','Pré-escola','Vespertino','aa7bc55d-4955-4ba7-8662-5d73c50df642',2026,20,'Sala 04')
ON CONFLICT (id) DO NOTHING;

-- ALUNOS (30)
INSERT INTO public.students (id, full_name, birth_date, gender, school_id, guardian_name, guardian_phone, mother_name, race_color, zone, is_active)
VALUES
  ('51000000-0001-4000-8000-000000000001','Ana Clara Sousa','2019-03-15','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Maria Sousa','(88)99901-0001','Maria Sousa','Parda','Urbana',true),
  ('51000000-0002-4000-8000-000000000002','Francisco Davi Lima','2019-05-22','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Joana Lima','(88)99901-0002','Joana Lima','Parda','Urbana',true),
  ('51000000-0003-4000-8000-000000000003','Maria Eduarda Ferreira','2019-01-10','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','José Ferreira','(88)99901-0003','Antônia Ferreira','Branca','Rural',true),
  ('51000000-0004-4000-8000-000000000004','Pedro Lucas Oliveira','2019-07-30','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Francisca Oliveira','(88)99901-0004','Francisca Oliveira','Preta','Urbana',true),
  ('51000000-0005-4000-8000-000000000005','Sophia Rodrigues','2019-11-08','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Carlos Rodrigues','(88)99901-0005','Lúcia Rodrigues','Parda','Urbana',true),
  ('51000000-0006-4000-8000-000000000006','Gabriel Nascimento','2018-02-14','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Roberto Nascimento','(88)99901-0006','Sandra Costa','Parda','Urbana',true),
  ('51000000-0007-4000-8000-000000000007','Beatriz Moreira','2018-06-20','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Francisco Moreira','(88)99901-0007','Rita Moreira','Indígena','Rural',true),
  ('51000000-0008-4000-8000-000000000008','Lucas Pereira','2018-09-05','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Antônio Pereira','(88)99901-0008','Maria Pereira','Parda','Urbana',true),
  ('51000000-0009-4000-8000-000000000009','Valentina Sousa','2018-04-18','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Raimundo Sousa','(88)99901-0009','Tereza Sousa','Branca','Urbana',true),
  ('51000000-0010-4000-8000-000000000010','Davi Almeida','2018-12-01','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Paulo Almeida','(88)99901-0010','Cláudia Almeida','Parda','Rural',true),
  ('51000000-0011-4000-8000-000000000011','Isabella Martins','2017-01-25','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','José Martins','(88)99901-0011','Ana Martins','Parda','Urbana',true),
  ('51000000-0012-4000-8000-000000000012','Enzo Rafael Barbosa','2017-03-12','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Rafael Barbosa','(88)99901-0012','Lúcia Barbosa','Preta','Urbana',true),
  ('51000000-0013-4000-8000-000000000013','Manuela Freitas','2017-08-19','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Marcos Freitas','(88)99901-0013','Joana Freitas','Parda','Rural',true),
  ('51000000-0014-4000-8000-000000000014','Arthur Costa','2017-05-07','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Fernando Costa','(88)99901-0014','Sandra Costa','Branca','Urbana',true),
  ('51000000-0015-4000-8000-000000000015','Helena Araújo','2017-10-30','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Luís Araújo','(88)99901-0015','Marta Araújo','Parda','Urbana',true),
  ('51000000-0016-4000-8000-000000000016','Lorenzo Cavalcante','2015-02-28','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','José Cavalcante','(88)99901-0016','Fátima Cavalcante','Parda','Urbana',true),
  ('51000000-0017-4000-8000-000000000017','Alice Silveira','2015-06-14','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Ricardo Silveira','(88)99901-0017','Vera Silveira','Branca','Urbana',true),
  ('51000000-0018-4000-8000-000000000018','Miguel Ribeiro','2015-09-03','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','André Ribeiro','(88)99901-0018','Regina Ribeiro','Parda','Rural',true),
  ('51000000-0019-4000-8000-000000000019','Laura Fernandes','2015-04-22','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Paulo Fernandes','(88)99901-0019','Eliane Fernandes','Parda','Urbana',true),
  ('51000000-0020-4000-8000-000000000020','Théo Barros','2015-11-17','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Marcos Barros','(88)99901-0020','Cláudia Barros','Preta','Urbana',true),
  ('51000000-0021-4000-8000-000000000021','Heitor Nogueira','2014-01-09','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Carlos Nogueira','(88)99901-0021','Neide Nogueira','Parda','Urbana',true),
  ('51000000-0022-4000-8000-000000000022','Cecília Duarte','2014-07-25','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Marcos Duarte','(88)99901-0022','Aparecida Duarte','Branca','Rural',true),
  ('51000000-0023-4000-8000-000000000023','Bernardo Teixeira','2014-03-14','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Luís Teixeira','(88)99901-0023','Rosa Teixeira','Parda','Urbana',true),
  ('51000000-0024-4000-8000-000000000024','Lara Vasconcelos','2014-10-06','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Pedro Vasconcelos','(88)99901-0024','Luzia Vasconcelos','Parda','Urbana',true),
  ('51000000-0025-4000-8000-000000000025','Nicolas Andrade','2014-05-19','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Fernando Andrade','(88)99901-0025','Marlene Andrade','Parda','Urbana',true),
  ('51000000-0026-4000-8000-000000000026','Liz Alencar','2021-02-10','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','José Alencar','(88)99901-0026','Maria Alencar','Parda','Urbana',true),
  ('51000000-0027-4000-8000-000000000027','Ravi Carvalho','2021-06-28','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Sérgio Carvalho','(88)99901-0027','Jéssica Carvalho','Branca','Urbana',true),
  ('51000000-0028-4000-8000-000000000028','Íris Moura','2021-04-15','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Diego Moura','(88)99901-0028','Tatiana Moura','Parda','Rural',true),
  ('51000000-0029-4000-8000-000000000029','Benício Santos','2021-08-03','M','aa7bc55d-4955-4ba7-8662-5d73c50df642','Leandro Santos','(88)99901-0029','Patrícia Santos','Preta','Urbana',true),
  ('51000000-0030-4000-8000-000000000030','Aurora Pinheiro','2021-12-20','F','aa7bc55d-4955-4ba7-8662-5d73c50df642','Tiago Pinheiro','(88)99901-0030','Camila Pinheiro','Parda','Urbana',true)
ON CONFLICT (id) DO NOTHING;

-- ENROLLMENTS
INSERT INTO public.enrollments (student_id, class_id, academic_year, status, enrollment_date)
SELECT s.sid, s.cid, 2026, 'Matriculado', '2026-01-20'::date
FROM (VALUES
  ('51000000-0001-4000-8000-000000000001'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0002-4000-8000-000000000002'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0003-4000-8000-000000000003'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0004-4000-8000-000000000004'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0005-4000-8000-000000000005'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0006-4000-8000-000000000006'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0007-4000-8000-000000000007'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0008-4000-8000-000000000008'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0009-4000-8000-000000000009'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0010-4000-8000-000000000010'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0011-4000-8000-000000000011'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0012-4000-8000-000000000012'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0013-4000-8000-000000000013'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0014-4000-8000-000000000014'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0015-4000-8000-000000000015'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),
  ('51000000-0016-4000-8000-000000000016'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0017-4000-8000-000000000017'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0018-4000-8000-000000000018'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0019-4000-8000-000000000019'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0020-4000-8000-000000000020'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),
  ('51000000-0021-4000-8000-000000000021'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0022-4000-8000-000000000022'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0023-4000-8000-000000000023'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0024-4000-8000-000000000024'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0025-4000-8000-000000000025'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),
  ('51000000-0026-4000-8000-000000000026'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0027-4000-8000-000000000027'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0028-4000-8000-000000000028'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0029-4000-8000-000000000029'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0030-4000-8000-000000000030'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid)
) AS s(sid, cid)
WHERE NOT EXISTS (SELECT 1 FROM public.enrollments e WHERE e.student_id = s.sid AND e.class_id = s.cid AND e.academic_year = 2026);

-- ATTENDANCE (~600)
INSERT INTO public.attendance (student_id, class_id, date, status)
SELECT s.sid, s.cid, d.dt::date,
  CASE
    WHEN s.sid IN ('51000000-0003-4000-8000-000000000003'::uuid,'51000000-0010-4000-8000-000000000010'::uuid)
      AND EXTRACT(DOW FROM d.dt) IN (1,3,5) THEN 'Falta'
    WHEN random() < 0.85 THEN 'Presente' ELSE 'Falta'
  END
FROM (VALUES
  ('51000000-0001-4000-8000-000000000001'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0002-4000-8000-000000000002'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0003-4000-8000-000000000003'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0004-4000-8000-000000000004'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0005-4000-8000-000000000005'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0006-4000-8000-000000000006'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0007-4000-8000-000000000007'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0008-4000-8000-000000000008'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0009-4000-8000-000000000009'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0010-4000-8000-000000000010'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0011-4000-8000-000000000011'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0012-4000-8000-000000000012'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0013-4000-8000-000000000013'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0014-4000-8000-000000000014'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0015-4000-8000-000000000015'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),
  ('51000000-0016-4000-8000-000000000016'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0017-4000-8000-000000000017'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0018-4000-8000-000000000018'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0019-4000-8000-000000000019'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0020-4000-8000-000000000020'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),
  ('51000000-0021-4000-8000-000000000021'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0022-4000-8000-000000000022'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0023-4000-8000-000000000023'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0024-4000-8000-000000000024'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0025-4000-8000-000000000025'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),
  ('51000000-0026-4000-8000-000000000026'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0027-4000-8000-000000000027'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0028-4000-8000-000000000028'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0029-4000-8000-000000000029'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid),('51000000-0030-4000-8000-000000000030'::uuid,'c1a55000-0004-4000-8000-000000000004'::uuid)
) AS s(sid, cid)
CROSS JOIN generate_series('2026-02-03'::date, '2026-02-28'::date, '1 day'::interval) AS d(dt)
WHERE EXTRACT(DOW FROM d.dt) NOT IN (0, 6);

-- GRADES Fund (Port + Mat)
INSERT INTO public.grades (student_id, class_id, subject_id, evaluation_period, grade_value)
SELECT s.sid, s.cid, sub.id, '1º Bimestre', ROUND((5 + random() * 5)::numeric, 1)
FROM (VALUES
  ('51000000-0001-4000-8000-000000000001'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0002-4000-8000-000000000002'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0003-4000-8000-000000000003'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0004-4000-8000-000000000004'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),('51000000-0005-4000-8000-000000000005'::uuid,'c1a55000-0001-4000-8000-000000000001'::uuid),
  ('51000000-0006-4000-8000-000000000006'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0007-4000-8000-000000000007'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0008-4000-8000-000000000008'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0009-4000-8000-000000000009'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),('51000000-0010-4000-8000-000000000010'::uuid,'c1a55000-0002-4000-8000-000000000002'::uuid),
  ('51000000-0011-4000-8000-000000000011'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0012-4000-8000-000000000012'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0013-4000-8000-000000000013'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0014-4000-8000-000000000014'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),('51000000-0015-4000-8000-000000000015'::uuid,'c1a55000-0003-4000-8000-000000000003'::uuid),
  ('51000000-0016-4000-8000-000000000016'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0017-4000-8000-000000000017'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0018-4000-8000-000000000018'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0019-4000-8000-000000000019'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),('51000000-0020-4000-8000-000000000020'::uuid,'b6b9f050-8a99-4650-8022-798e5ab3f692'::uuid),
  ('51000000-0021-4000-8000-000000000021'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0022-4000-8000-000000000022'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0023-4000-8000-000000000023'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0024-4000-8000-000000000024'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid),('51000000-0025-4000-8000-000000000025'::uuid,'2f0e5622-e6f0-4f0f-b394-67cbefdc1f1a'::uuid)
) AS s(sid, cid)
CROSS JOIN (SELECT id FROM public.subjects WHERE name IN ('Português', 'Matemática') AND education_level IS NULL LIMIT 2) sub;

-- Pré-II concept grades
INSERT INTO public.grades (student_id, class_id, subject_id, evaluation_period, grade_concept)
VALUES
  ('51000000-0026-4000-8000-000000000026','c1a55000-0004-4000-8000-000000000004','000d637a-30bd-4f41-8235-f37293946fb4','1º Bimestre','A - Atingiu'),
  ('51000000-0027-4000-8000-000000000027','c1a55000-0004-4000-8000-000000000004','000d637a-30bd-4f41-8235-f37293946fb4','1º Bimestre','PA - Parcialmente Atingiu'),
  ('51000000-0028-4000-8000-000000000028','c1a55000-0004-4000-8000-000000000004','000d637a-30bd-4f41-8235-f37293946fb4','1º Bimestre','A - Atingiu'),
  ('51000000-0029-4000-8000-000000000029','c1a55000-0004-4000-8000-000000000004','000d637a-30bd-4f41-8235-f37293946fb4','1º Bimestre','A - Atingiu'),
  ('51000000-0030-4000-8000-000000000030','c1a55000-0004-4000-8000-000000000004','000d637a-30bd-4f41-8235-f37293946fb4','1º Bimestre','NA - Não Atingiu');

-- COMMUNICATIONS
INSERT INTO public.communications (id, title, message, priority, target_roles, author_id, school_id, is_published)
VALUES
  ('cc000000-0001-4000-8000-000000000001','Calendário Letivo 2026 Aprovado','O Conselho Municipal de Educação aprovou o calendário letivo 2026.','alta',ARRAY['diretor','secretario_escolar','professor'],'2ab88810-6727-4fc5-bcc6-1e2b6e9c0c4b',NULL,true),
  ('cc000000-0002-4000-8000-000000000002','Reunião de Pais - 1º Bimestre','Convidamos todos os pais para a reunião de resultados do 1º bimestre.','normal',ARRAY['pai_responsavel'],'2ab88810-6727-4fc5-bcc6-1e2b6e9c0c4b','aa7bc55d-4955-4ba7-8662-5d73c50df642',true),
  ('cc000000-0003-4000-8000-000000000003','Campanha de Vacinação','Campanha de vacinação em todas as escolas municipais.','alta',ARRAY[]::text[],'2ab88810-6727-4fc5-bcc6-1e2b6e9c0c4b',NULL,true)
ON CONFLICT (id) DO NOTHING;
