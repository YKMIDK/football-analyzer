@echo off
cd /d "%~dp0"
if not exist .venv py -3.12 -m venv .venv
call .venv\Scripts\activate
pip install -q -e . && python -m match_analysis.replay demo
pause
