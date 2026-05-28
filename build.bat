@echo off
echo ============================================
echo   SIG Escolar - Script de Build Local
echo ============================================
echo.

echo [1/4] Limpando build anterior...
if exist dist (
    rmdir /s /q dist
    echo   Pasta dist removida.
)

echo [2/4] Verificando tipos TypeScript...
call npx tsc --noEmit
if %errorlevel% neq 0 (
    echo.
    echo ERRO: Falha na verificacao de tipos!
    pause
    exit /b 1
)
echo   OK - Sem erros de tipo.

echo [3/4] Executando testes unitarios...
call npm test
if %errorlevel% neq 0 (
    echo.
    echo AVISO: Alguns testes falharam, continuando build...
)

echo [4/4] Gerando build de producao...
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo ERRO: Falha no build!
    pause
    exit /b 1
)

echo.
echo ============================================
echo   BUILD CONCLUIDO COM SUCESSO!
echo ============================================
echo.
echo   Pasta de saida: dist/
echo   Pronto para deploy em servidor local ou hosting.
echo.
pause
