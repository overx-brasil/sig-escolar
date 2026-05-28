@echo off
REM ============================================
REM SCRIPT DE BUILD LOCAL - SIGESCOLAR-V.2.0
REM Mantido em sigilo - Sem exposiçao publica
REM ============================================

echo.
echo ============================================
echo    BUILD DE PRODUCAO - SIGESCOLAR V.2.0
echo ============================================
echo.

echo [1/4] Limpando build anterior...
if exist "dist" (
    rd /s /q "dist"
    echo    Build anterior removido.
) else (
    echo    Nenhum build anterior encontrado.
)
echo.

echo [2/4] Instalando dependencias...
call npm install --silent
if errorlevel 1 (
    echo    ERRO: Falha ao instalar dependencias!
    pause
    exit /b 1
)
echo    Dependencias instaladas.
echo.

echo [3/4] Executando build...
call npm run build
if errorlevel 1 (
    echo.
    echo    ERRO: Build falhou!
    echo    Verifique os erros acima e corrija antes de prosseguir.
    pause
    exit /b 1
)
echo.

echo [4/4] Verificando build...
if exist "dist\index.html" (
    echo    Build verificado com sucesso!
) else (
    echo    ERRO: Arquivos de build nao encontrados!
    pause
    exit /b 1
)
echo.

echo ============================================
echo    BUILD CONCLUIDO COM SUCESSO!
echo ============================================
echo.
echo    Pasta: dist/
echo    Data: %date% - %time%
echo.
echo    Proximos passos:
echo    - Testar localmente: npm run preview
echo    - Deploy privado: (seu metodo interno)
echo.
pause
