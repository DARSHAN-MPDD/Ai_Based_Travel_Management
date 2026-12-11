@echo off
:: TravelMind AI - Database Backup Script
:: Creates a timestamped backup of the travelmind_ai database

set "BACKUP_DIR=..\backups"
set "DB_NAME=travelmind_ai"
set "DB_USER=root"

for /f "tokens=2 delims==" %%a in ('wmic os get localdatetime /format:value ^| find "LocalDateTime"') do set "DT=%%a"
set "TIMESTAMP=%DT:~0,4%%DT:~4,2%%DT:~6,2%_%DT:~8,2%%DT:~10,2%%DT:~12,2%"

set "BACKUP_FILE=%BACKUP_DIR%\travelmind_ai_backup_%TIMESTAMP%.sql"

if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

echo Backing up database %DB_NAME% to %BACKUP_FILE%...
mysqldump -u %DB_USER% %DB_NAME% > "%BACKUP_FILE%"

if %ERRORLEVEL% EQU 0 (
    echo Backup completed successfully: %BACKUP_FILE%
) else (
    echo Backup failed with error code %ERRORLEVEL%
    exit /b %ERRORLEVEL%
)
