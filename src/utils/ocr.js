const { exec } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const Tesseract = require('tesseract.js');

const ocrScriptPath = path.join(__dirname, '..', '..', '.agents', 'skills', 'paddleocr-text-recognition', 'scripts', 'ocr_caller.py');
const settingsPath = path.join(__dirname, '..', '..', 'data', 'settings.json');

/**
 * Extracts text from an image URL using the PaddleOCR skill script or local Tesseract based on settings.
 * @param {string} url - The URL of the image.
 * @returns {Promise<string>} The extracted text.
 */
async function extractTextFromImageUrl(url) {
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));

    // Local Offline OCR with Tesseract
    if (settings.useLocalOCR) {
        console.log("Using Local Tesseract OCR...");
        const worker = await Tesseract.createWorker('eng');
        const ret = await worker.recognize(url);
        await worker.terminate();
        return ret.data.text;
    }

    // Default: Cloud PaddleOCR API
    const tmpPath = path.join(os.tmpdir(), `ocr_${Date.now()}.png`);

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to fetch image: ${response.statusText}`);
        const arrayBuffer = await response.arrayBuffer();
        fs.writeFileSync(tmpPath, Buffer.from(arrayBuffer));
    } catch (err) {
        throw new Error(`Error downloading image from Discord: ${err.message}`);
    }

    return new Promise((resolve, reject) => {
        const cwd = path.join(__dirname, '..', '..');
        const command = `python3 "${ocrScriptPath}" --file-path "${tmpPath}" --pretty`;

        exec(command, { cwd }, (error, stdout, stderr) => {
            if (fs.existsSync(tmpPath)) {
                try { fs.unlinkSync(tmpPath); } catch (e) { }
            }

            if (error && !stdout) {
                return reject(error);
            }

            try {
                const result = JSON.parse(stdout);
                if (!result.ok) {
                    return reject(new Error(result.error?.message || "OCR parsing failed"));
                }
                resolve(result.text);
            } catch (parseError) {
                reject(new Error(`Failed to parse OCR script output: ${parseError.message}\nRaw Output: ${stdout}`));
            }
        });
    });
}

/**
 * Parses OCR extracted text to find dino name and level.
 */
function parseTextForDino(text, knownDinoNames) {
    let lowerText = text.toLowerCase();

    // To prevent matching parent dinos in the Ancestry section, truncate text after ancestry keywords
    const ancestryKeywords = ["ancestry", "ancestor", "maternal", "paternal", "parent", "gia phả", "tổ tiên", "phả hệ"];
    for (const kw of ancestryKeywords) {
        const idx = lowerText.indexOf(kw);
        if (idx !== -1) {
            lowerText = lowerText.substring(0, idx);
        }
    }

    let foundDino = null;
    for (const name of knownDinoNames) {
        if (lowerText.includes(name.toLowerCase())) {
            foundDino = name;
            break;
        }
    }

    let level = null;

    // Pattern 1: DinoName followed by a number (e.g., "Managarmr 326")
    if (foundDino) {
        const nameRegex = new RegExp(`${foundDino}\\s+(\\d+)`, 'i');
        const match = lowerText.match(nameRegex);
        if (match && match[1]) {
            level = parseInt(match[1], 10);
        }
    }

    // Pattern 2: "Tamed (326)", "Wild (326)", "Lv 326"
    if (!level) {
        const tamedMatch = lowerText.match(/(?:tamed|wild|lvl|lv|level)[.\\s(]*(\\d+)/i);
        if (tamedMatch && tamedMatch[1]) {
            level = parseInt(tamedMatch[1], 10);
        }
    }

    return { dinoName: foundDino, level };
}

module.exports = { extractTextFromImageUrl, parseTextForDino };
