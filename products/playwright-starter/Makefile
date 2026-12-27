.PHONY: install test smoke api headed report demo clean
install:
	python -m pip install -r requirements.txt
	python -m playwright install chromium
test:
	python -m pytest
smoke:
	python -m pytest -m smoke
api:
	python -m pytest -m api
headed:
	python -m pytest -m smoke --headed --slowmo 300
report:
	python tools/testlens/testlens.py test-results/junit.xml -o test-results/report.html --title "Local run"
demo:
	python -m demo_app.server --port 8000
clean:
	rm -rf test-results .pytest_cache
