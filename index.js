require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    REST,
    Routes,
    Events,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder
} = require("discord.js");

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// Slash command setup
const commands = [
    new SlashCommandBuilder()
        .setName("feedback")
        .setDescription("Send feedback about staff/service")
].map(cmd => cmd.toJSON());

client.once(Events.ClientReady, async () => {
    console.log(`${client.user.tag} is online`);

    const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

    await rest.put(
        Routes.applicationGuildCommands(
            process.env.CLIENT_ID,
            process.env.GUILD_ID
        ),
        { body: commands }
    );

    console.log("Slash command registered");
});

// Handle /feedback
client.on(Events.InteractionCreate, async (interaction) => {

    // /feedback command
    if (interaction.isChatInputCommand() && interaction.commandName === "feedback") {

        const menu = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId("rating")
                .setPlaceholder("⭐ Select your rating")
                .addOptions(
                    { label: "1 Star", value: "1" },
                    { label: "2 Stars", value: "2" },
                    { label: "3 Stars", value: "3" },
                    { label: "4 Stars", value: "4" },
                    { label: "5 Stars", value: "5" }
                )
        );

        return interaction.reply({
            content: "⭐ Please select your rating below, then you will send your feedback.",
            components: [menu],
            ephemeral: true
        });
    }

    // rating selection
    if (interaction.isStringSelectMenu() && interaction.customId === "rating") {

        const rating = interaction.values[0];

        await interaction.reply({
            content: `You selected ⭐ ${rating} stars. Now reply with your feedback message in chat.`,
            ephemeral: true
        });

        const filter = m => m.author.id === interaction.user.id;

        const channel = interaction.channel;

        channel.awaitMessages({ filter, max: 1, time: 60000, errors: ["time"] })
            .then(async collected => {

                const feedbackText = collected.first().content;

                const embed = new EmbedBuilder()
                    .setTitle("📩 New Feedback Received")
                    .addFields(
                        { name: "User", value: `<@${interaction.user.id}>` },
                        { name: "Rating", value: `${rating} ⭐` },
                        { name: "Feedback", value: feedbackText }
                    )
                    .setColor("Gold");

                const staffChannel = await client.channels.fetch(process.env.FEEDBACK_CHANNEL_ID);

                staffChannel.send({ embeds: [embed] });

                interaction.followUp({
                    content: "✅ Thanks for your feedback!",
                    ephemeral: true
                });

            })
            .catch(() => {
                interaction.followUp({
                    content: "❌ You took too long to respond.",
                    ephemeral: true
                });
            });
    }
});

client.login(process.env.TOKEN);