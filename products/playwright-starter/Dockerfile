# Runs the suite in a clean container. Browsers are installed by the same
# Playwright version that pip installs, so they always match.
FROM python:3.12-slim
WORKDIR /suite
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
 && python -m playwright install --with-deps chromium
COPY . .
ENTRYPOINT ["python", "-m", "pytest"]
CMD ["-m", "smoke or api"]
