const fs = require('node:fs');
const path = require('node:path');

const dinosPath = path.join(__dirname, '..', '..', 'data', 'dinos.json');
const settingsPath = path.join(__dirname, '..', '..', 'data', 'settings.json');

function getPrice(dinoName, level) {
    const dinos = JSON.parse(fs.readFileSync(dinosPath, 'utf8'));
    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));

    const dino = dinos.find(d => d.name.toLowerCase() === dinoName.toLowerCase());

    if (!dino) {
        return { error: `Dinosaur "${dinoName}" not found in the shop database.` };
    }

    const { shopPrice, minLevel, minLevelPercentage, levelRules } = dino;
    const targetMinLevel = minLevel || settings.baseMinLevel;

    const targetMinLevelPercentage = minLevelPercentage || settings.absoluteMinPercent || 0.6;
    const targetRules = levelRules || [
        { max: 100, percent: 0.10 },
        { max: 200, percent: 0.30 },
        { max: 300, percent: 0.50 }
    ];

    let finalPrice;

    if (level >= targetMinLevel) {
        finalPrice = shopPrice * targetMinLevelPercentage;
    } else {
        let matchedPercent = 0.10;
        for (const rule of targetRules) {
            if (level < rule.max) {
                matchedPercent = rule.percent;
                break;
            }
        }
        finalPrice = shopPrice * matchedPercent;
    }

    return {
        dinoName: dino.name,
        level,
        shopPrice,
        targetMinLevel,
        finalPrice: Math.round(finalPrice),
        percentage: Math.round((finalPrice / shopPrice) * 100)
    };
}

module.exports = { getPrice };
