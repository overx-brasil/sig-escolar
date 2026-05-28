@echo off
REM ============================================
REM SCRIPT DE TESTES LOCAIS - SIGESCOLAR-V.2.0
REM Mantido em sigilo - Sem exposiçao publica
REM ============================================

echo.
echo ============================================
echo    TESTES AUTOMATIZADOS - SIGESCOLAR V.2.0
echo ============================================
echo.

echo [1/3] Executando testes unitarios...
call npm test
if errorlevel 1 (
    echo.
    echo    ERRO: Alguns testes falharam!
    echo    Verifique os detalhes acima.
    pause
    exit /b 1
)
echo.

echo [2/3] Gerando relatorio de coverage...
call npm test -- --coverage --reporter=json --outputFile=test-results.json
if errorlevel 1 (
    echo    AVISO: Falha ao gerar relatorio de coverage.
    echo    Continuando mesmo assim...
) else (
    echo    Relatorio gerado: test-results.json
)
echo.

echo [3/3] Resumo dos testes...
echo.
echo    ============================================
echo       RESUMO - TESTES CONCLUÍDOS
echo    ============================================
echo.
echo    Data: %date% - %time%
echo    Status: SUCESSO
echo.
echo    Arquivos de teste criados:
echo    - src/test/example.test.tsx
echo    - src/lib/__tests__/*.test.ts (8 arquivos)
echo    - src/hooks/__tests__/*.test.tsx (3 arquivos)
echo    - src/schemas/__tests__/schemas.test.ts
echo    - src/stores/__tests__/useGodModeStore.test.ts
echo    - src/contexts/__tests__/AuthContext.test.tsx
echo    - src/components/__tests__/ErrorBoundary.test.tsx
echo.
echo    Para rodar testes E2E:
echo    - npx playwright test
echo.
pause
