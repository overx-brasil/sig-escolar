-- ==========================================
-- SEED: 9 FUNCIONALIDADES CRÍTICAS (MOCK REALISTA)
-- Data: 2026-04-21
-- ==========================================

DO $$ 
DECLARE
    v_school_id UUID;
    v_teacher_id UUID;
    v_user_id UUID;
BEGIN
    -- Pegar IDs de referência para integridade
    SELECT id INTO v_school_id FROM public.schools LIMIT 1;
    SELECT id INTO v_teacher_id FROM public.teachers LIMIT 1;
    SELECT id INTO v_user_id FROM public.profiles LIMIT 1;

    IF v_school_id IS NULL THEN
       RAISE NOTICE 'Nenhuma escola encontrada. O seed pode falhar em tabelas com FK obrigatória.';
    END IF;

    -- 1. SEED: IEG-M (FUNC 06)
    INSERT INTO public.iegm_data (municipio_cod, municipio_nome, ano, d_educacao, d_saude, d_planejamento, d_gestao_fiscal, d_defesa_civil, d_meio_ambiente, d_governanca_ti, conceito_geral, score_geral)
    VALUES 
    ('290001', 'Brumado', 2023, 8.5, 7.2, 6.8, 8.0, 9.1, 7.5, 7.0, 'B', 7.8),
    ('290001', 'Brumado', 2024, 8.7, 7.5, 7.2, 8.2, 9.3, 7.8, 7.5, 'B', 8.1)
    ON CONFLICT (municipio_cod, ano) DO NOTHING;

    -- 2. SEED: PME Goals (FUNC 08)
    INSERT INTO public.pme_goals (school_id, numero_meta, descricao_meta, indicador, valor_base, valor_meta, valor_atual, prazo_pme, status, responsavel)
    VALUES 
    (v_school_id, 1, 'Universalizar a educação infantil na pré-escola para as crianças de 4 a 5 anos de idade.', 'Taxa de Matrícula', 80, 100, 98.4, '2024-12-31', 'no_prazo', 'Pedagógico'),
    (v_school_id, 3, 'Universalizar o atendimento escolar para toda a população de 15 a 17 anos.', 'Matrículas Médio', 65, 100, 85.2, '2024-12-31', 'atencao', 'Gabinete'),
    (v_school_id, 7, 'Fomentar a qualidade da educação básica em todas as etapas (Ideb).', 'IDEB Anos Iniciais', 5.2, 6.0, 6.2, '2025-12-31', 'atingida', 'Secretaria'),
    (v_school_id, 18, 'Assegurar planos de Carreira para os profissionais do magistério.', 'Plano Aprovado', 0, 100, 100, '2022-12-31', 'atingida', 'RH')
    ON CONFLICT DO NOTHING;

    -- 3. SEED: Estágio Probatório (FUNC 02)
    IF v_teacher_id IS NOT NULL THEN
        INSERT INTO public.probation_schedule (teacher_id, data_admissao, status_geral)
        VALUES (v_teacher_id, '2024-01-15', 'em_estagio')
        ON CONFLICT (teacher_id) DO NOTHING;

        -- Criar avaliação mock (1ª Fase)
        INSERT INTO public.probation_evaluations (teacher_id, avaliador_id, periodo, data_avaliacao, pontualidade, assiduidade, disciplina, iniciativa, produtividade, qualidade_trabalho, relacionamento, conhecimento_tecnico, status, resultado)
        VALUES (v_teacher_id, v_user_id, 1, CURRENT_DATE - INTERVAL '30 days', 9.0, 9.5, 8.5, 7.0, 8.0, 9.0, 8.5, 9.0, 'assinado', 'aprovado')
        ON CONFLICT DO NOTHING;
    END IF;

    -- 4. SEED: Transporte Rural (FUNC 09)
    INSERT INTO public.school_rural_status (school_id, pct_alunos_rurais, elegivel_fundeb, elegivel_pdde_agua, elegivel_pdde_campo)
    VALUES (v_school_id, 58.5, true, true, true)
    ON CONFLICT (school_id) DO NOTHING;

    -- 5. SEED: Bombeiros (FUNC 05)
    INSERT INTO public.fire_safety_certificates (school_id, numero_certificado, data_emissao, data_validade, status)
    VALUES (v_school_id, 'AVCB-2026-001', CURRENT_DATE - INTERVAL '6 months', CURRENT_DATE + INTERVAL '6 months', 'valido')
    ON CONFLICT (numero_certificado) DO NOTHING;

    -- 6. SEED: Estoque (FUNC 03)
    INSERT INTO public.meal_inventory (school_id, item_name, quantity, min_quantity, category, unit, data_validade, lote)
    VALUES 
    (v_school_id, 'Feijão Carioca', 150, 50, 'Grãos', 'kg', CURRENT_DATE + INTERVAL '5 days', 'LOTE-A1'),
    (v_school_id, 'Leite em Pó', 12, 10, 'Laticínios', 'un', CURRENT_DATE - INTERVAL '1 day', 'LOTE-X2')
    ON CONFLICT DO NOTHING;

END $$;
