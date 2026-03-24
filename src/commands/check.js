const { SlashCommandBuilder } = require('discord.js');
const { getPrice } = require('../utils/calculator');
const { extractTextFromImageUrl, parseTextForDino } = require('../utils/ocr');
const fs = require('node:fs');
const path = require('node:path');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('check')
        .setDescription('Kiểm tra giá khủng long thông qua text hoặc hình ảnh')
        .addSubcommand(subcommand =>
            subcommand
                .setName('ten-khung-long')
                .setDescription('Kiểm tra giá bằng cách nhập tên và cấp độ')
                .addStringOption(option =>
                    option.setName('ten')
                        .setDescription('Tên của Dinosaur (VD: Managarmr)')
                        .setAutocomplete(true)
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('cap-do')
                        .setDescription('Cấp độ (Level) của khủng long')
                        .setRequired(true))
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('hinh-anh')
                .setDescription('Kiểm tra giá trị thông qua ảnh chụp màn hình (OCR)')
                .addAttachmentOption(option =>
                    option.setName('anh-chup')
                        .setDescription('Ảnh có chứa tên và cấp độ của khủng long')
                        .setRequired(true))
        ),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused().toLowerCase();
        const dinosPath = path.join(__dirname, '..', '..', 'data', 'dinos.json');

        let dinos = [];
        try {
            dinos = JSON.parse(fs.readFileSync(dinosPath, 'utf8'));
        } catch (err) {
            console.error(err);
        }

        const choices = dinos.map(d => d.name);
        // Filter down to max 25 entries (Discord hard limit) based on the user's typed name
        const filtered = choices.filter(choice => choice.toLowerCase().includes(focusedValue)).slice(0, 25);

        await interaction.respond(
            filtered.map(choice => ({ name: choice, value: choice }))
        );
    },

    async execute(interaction) {
        await interaction.deferReply();

        if (interaction.options.getSubcommand() === 'ten-khung-long') {
            const dinoName = interaction.options.getString('ten');
            const level = interaction.options.getInteger('cap-do');

            const result = getPrice(dinoName, level);
            if (result.error) {
                return interaction.editReply(`❌ Lỗi: ${result.error}`);
            }

            const msg = `**${result.dinoName} (Cấp độ ${result.level})**\n> 🏬 Giá bán trên Shop: \`${result.shopPrice}\` điểm\n> 💰 Mức giá giao dịch hợp lý: **${result.finalPrice}** points (${result.percentage}%)`;
            await interaction.editReply(msg);

        } else if (interaction.options.getSubcommand() === 'hinh-anh') {
            const attachment = interaction.options.getAttachment('anh-chup');

            const dinosPath = path.join(__dirname, '..', '..', 'data', 'dinos.json');
            const knownDinos = JSON.parse(fs.readFileSync(dinosPath, 'utf8')).map(d => d.name);

            await interaction.editReply('Đang lấy thông tin từ chợ...');

            try {
                const extractedText = await extractTextFromImageUrl(attachment.url);
                const { dinoName, level } = parseTextForDino(extractedText, knownDinos);

                if (!dinoName || !level) {
                    return interaction.editReply(`❌ Không thể tìm thấy tên hoặc số level của khủng long trong ảnh.\n*Nội dung đọc được:* \`${extractedText.slice(0, 50).replace(/\\n/g, ' ')}...\``);
                }

                const result = getPrice(dinoName, level);
                if (result.error) {
                    return interaction.editReply(`⚠️ Nhận diện được **${dinoName} Lv${level}**, nhưng có lỗi: ${result.error}`);
                }

                const msg = `**Đã quét thành công từ ảnh!**\n**${result.dinoName} (Cấp độ ${result.level})**\n> 🏬 Giá bán trên Shop: \`${result.shopPrice}\` points\n> 💰 Mức giá giao dịch hợp lý: **${result.finalPrice}** points (${result.percentage}%)`;
                await interaction.editReply(msg);

            } catch (error) {
                console.error(error);
                await interaction.editReply(`❌ Quá trình đọc ảnh thất bại: ${error.message}`);
            }
        }
    }
};
