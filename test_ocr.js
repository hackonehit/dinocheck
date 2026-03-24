const { execSync } = require('node:child_process');
require('dotenv').config();
const path = require('node:path');

const ocrScriptPath = path.join(__dirname, '.agents', 'skills', 'paddleocr-text-recognition', 'scripts', 'ocr_caller.py');
const { parseTextForDino } = require('./src/utils/ocr.js');
const fs = require('node:fs');

const knownDinos = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'dinos.json'), 'utf8')).map(d => d.name);

for (const img of ['resources/image.webp']) {
    console.log(`\n--- Testing ${img} ---`);
    try {
        const stdout = execSync(`python3 "${ocrScriptPath}" --file-path "${img}" --pretty`, {
            env: { ...process.env, PATH: process.env.PATH }
        });
        const result = JSON.parse(stdout.toString());
        console.log("Extracted Text:", result.text);

        const parsed = parseTextForDino(result.text, knownDinos);
        console.log("Parsed Name / Level:", parsed);
    } catch (err) {
        console.error("Exec error:", err.message);
        if (err.stdout) console.log("Stdout:", err.stdout.toString());
    }
}
