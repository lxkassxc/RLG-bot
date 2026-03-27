require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// 🔧 IDs
const TEAM_CHANNEL_ID = "1486927907723940032";
const CHANGELOG_CHANNEL_ID = "1484243352298979499";
const CHANGELOG_PING_ROLE_ID = "1484243200997724230";
const ANNOUNCE_CHANNEL_ID = "1484243348406407189";
const ANNOUNCE_ROLE_ID = "1484243200997724230";
const SUPPORT_CHANNEL_ID = "1484243515138375993";

// 🔒 PERMISSION
const ALLOWED_ROLE_ID = "1484243048211681550";

// 🔥 TEAM
const categories = [
  {
    name: "👑 MANAGEMENT",
    roles: [
      { id: "1484243048211681550", name: "Projektinhaber" },
      { id: "1484243051571449919", name: "Projektleitung" },
      { id: "1484243052900909096", name: "Stv. Projektleitung" },
      { id: "1484243054914306271", name: "Teamleitung" }
    ]
  },
  {
    name: "👑 ADMINISTRATION",
    roles: [
      { id: "1484243056982098021", name: "Sr Administrator" },
      { id: "1484243057770762412", name: "Administrator" }
    ]
  },
  {
    name: "💻 DEVELOPMENT",
    roles: [
      { id: "1484243058710024284", name: "Lead Developer" },
      { id: "1484243059607863468", name: "Developer" }
    ]
  },
  {
    name: "🛡️ MODERATION",
    roles: [
      { id: "1484243060434145460", name: "Sr Moderator" },
      { id: "1484243061541179402", name: "Moderator" }
    ]
  },
  {
    name: "💬 SUPPORT",
    roles: [
      { id: "1484243062388428890", name: "Supporter" },
      { id: "1484243063651172583", name: "T-Supporter" }
    ]
  }
];

// 🔥 STATUS
function getStatusEmoji(status) {
  if (status === "online") return "🟢";
  if (status === "idle") return "🌙";
  if (status === "dnd") return "⛔";
  return "⚫";
}

// 🔥 TEAM EMBED
async function buildTeamEmbed(channel) {

  const embed = new EmbedBuilder()
    .setTitle("📊 TEAM DASHBOARD")
    .setColor("#5865F2")
    .setFooter({ text: "🔄 Klick zum Aktualisieren" })
    .setTimestamp();

  for (const category of categories) {
    let text = "";

    for (const roleData of category.roles) {
      const role = channel.guild.roles.cache.get(roleData.id);
      if (!role) continue;

      const members = role.members.map(m => {
        const status = getStatusEmoji(m.presence?.status);
        const name = m.nickname || m.user.username;
        
        return `↳ ${status} ${name}`;
      }).join("\n");

      text += `\n${roleData.name}\n${members || "↳ Keine Mitglieder"}\n`;
    }

    embed.addFields({ name: category.name, value: text });
  }

  return embed;
}

// 🔄 TEAM UPDATE
async function updateTeamMessage(channel) {
  const embed = await buildTeamEmbed(channel);

  const messages = await channel.messages.fetch({ limit: 5 });
  const botMessage = messages.find(m => m.author.id === client.user.id);

  if (botMessage) {
    await botMessage.edit({ embeds: [embed], components: [button] });
  } else {
    await channel.send({ embeds: [embed], components: [button] });
  }
}

// 🔘 BUTTON
const button = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId('refresh')
    .setLabel('🔄 Aktualisieren')
    .setStyle(ButtonStyle.Primary)
);

// 🔘 BUTTON CLICK
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId === 'refresh') {
    await interaction.deferUpdate();
  }
});

// 🔥 LIVE UPDATE (ROLLENÄNDERUNG)
client.on('guildMemberUpdate', async (oldMember, newMember) => {
  if (oldMember.roles.cache.size === newMember.roles.cache.size) return;

  const channel = await client.channels.fetch(TEAM_CHANNEL_ID);
  if (channel) updateTeamMessage(channel);
});

// 🔥 SUPPORT STATUS
function isSupportOpen() {
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours();
  const minute = now.getMinutes();
  const currentTime = hour + minute / 60;

  const schedule = {
    1: [15, 22],
    2: [15, 22],
    3: [15, 22],
    4: [15, 22],
    5: [14.5, 22],
    6: [12, 24],
    0: [10, 24]
  };

  const today = schedule[day];
  if (!today) return false;

  return currentTime >= today[0] && currentTime <= today[1];
}

// 🔥 SUPPORT PANEL
async function updateSupportPanel(channel) {
  const open = isSupportOpen();

  const embed = new EmbedBuilder()
    .setColor(open ? "#2ecc71" : "#e74c3c")
    .setTitle("🕒 Support Zeiten 🕒")
    .setDescription(
`${open ? "🟢 Support ist GEÖFFNET" : "🔴 Support ist GESCHLOSSEN"}

━━━━━━━━━━━━━━━━━━━━

Montag - 15:00 bis 22:00  
Dienstag - 15:00 bis 22:00  
Mittwoch - 15:00 bis 22:00  
Donnerstag - 15:00 bis 22:00  
Freitag - 14:30 bis 22:00  
Samstag - 12:00 bis 00:00  
Sonntag - 10:00 bis 00:00`
    )
    .setTimestamp();

  const messages = await channel.messages.fetch({ limit: 10 });
  const botMessage = messages.find(m => m.author.id === client.user.id);

  if (botMessage) {
    await botMessage.edit({ embeds: [embed] });
  } else {
    await channel.send({ embeds: [embed] });
  }
}

// 🔥 COMMANDS
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // 🔒 PERMISSION
  if (
    message.content.startsWith('!changelog') ||
    message.content.startsWith('!announce')
  ) {
    if (!message.member.roles.cache.has(ALLOWED_ROLE_ID)) {
      return message.reply("❌ Keine Berechtigung!");
    }
  }

  /// ========================
// 🔥 CHANGELOG (FULL SYSTEM)
// ========================
if (message.content.startsWith('!changelog')) {

  const args = message.content.replace('!changelog', '').trim().split('|');
  const title = args[0] || "Update";
  const changes = args.slice(1);

  let features = [];
  let fixes = [];
  let changesList = [];

  // 🔥 SORTIERUNG
  for (const change of changes) {
    const text = change.trim();

    if (text.startsWith('+')) {
      features.push(text.substring(1).trim());
    } else if (text.startsWith('-')) {
      fixes.push(text.substring(1).trim());
    } else if (text.startsWith('*')) {
      changesList.push(text.substring(1).trim());
    } else {
      changesList.push(text);
    }
  }

  // 🔥 FORMAT (mit Unterpunkten)
  function formatList(list) {
    return list.map(item => {
      const parts = item.split('>');
      const main = parts[0].trim();
      const subs = parts.slice(1);

      let text = `➤ ${main}`;

      if (subs.length > 0) {
        text += "\n" + subs.map(s => `   • ${s.trim()}`).join("\n");
      }

      return text;
    }).join("\n");
  }

  const embed = new EmbedBuilder()
    .setTitle(`📢 ${title}`)
    .setTimestamp();

  // 🎨 Farbe automatisch
  if (features.length > 0) embed.setColor("#2ecc71");
  else if (fixes.length > 0) embed.setColor("#e74c3c");
  else embed.setColor("#f1c40f");

  if (features.length > 0) {
    embed.addFields({
      name: "🟢 Features",
      value: formatList(features),
      inline: false
    });
  }

  if (fixes.length > 0) {
    embed.addFields({
      name: "🔴 Bugfixes",
      value: formatList(fixes),
      inline: false
    });
  }

  if (changesList.length > 0) {
    embed.addFields({
      name: "🟡 Änderungen",
      value: formatList(changesList),
      inline: false
    });
  }

  const channel = await client.channels.fetch(CHANGELOG_CHANNEL_ID);
  if (!channel) return;

  await channel.send({
    content: `<@&${CHANGELOG_PING_ROLE_ID}>`,
    embeds: [embed]
  });
}

// ========================
// 📣 ANNOUNCE (MULTI DESIGN)
// ========================
if (message.content.startsWith('!announce')) {

  const args = message.content.replace('!announce', '').trim().split('|');

  // 🔥 TYPE (warn / info / event)
  const type = (args[0] || "info").toLowerCase();
  const title = args[1] || "Ankündigung";
  const content = args.slice(2).join("\n");

  let color, emoji, banner;

  // 🎨 DESIGN SYSTEM
  switch (type) {
    case "warn":
      color = "#e74c3c"; // rot
      emoji = "⚠️";
      banner = "https://i.imgur.com/Z6aZ7Yb.png";
      break;

    case "event":
      color = "#9b59b6"; // lila
      emoji = "🎉";
      banner = "https://i.imgur.com/JYUB0m3.png";
      break;

    case "info":
    default:
      color = "#3498db"; // blau
      emoji = "📢";
      banner = "https://i.imgur.com/8Km9tLL.png";
      break;
  }

  const embed = new EmbedBuilder()
    .setColor(color)

    // 🔥 HEADER
    .setTitle(`${emoji}━━━━━━━━━━━━━━━━━━━━━━━━━━━━${emoji}`)

    // 🔥 CONTENT
    .setDescription(
`# ${title.toUpperCase()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${content || "Keine Details angegeben."}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
    )

    // 🖼️ BANNER
    .setImage(banner)

    // 🔥 EXTRA
    .addFields({
      name: "📣 INFORMATION",
      value: "Bitte aufmerksam lesen!",
      inline: false
    })

    .setFooter({ text: "📡 Offizielle Server Ankündigung" })
    .setTimestamp();

  const channel = await client.channels.fetch(ANNOUNCE_CHANNEL_ID);
  if (!channel) return;

  await channel.send({
    content: `<@&${ANNOUNCE_ROLE_ID}>`,
    embeds: [embed]
  });
}

  // 🔥 SUPPORT COMMAND
  if (message.content === '!supportzeiten') {
    if (message.channel.id !== SUPPORT_CHANNEL_ID) {
      return message.reply("❌ Nur im Support Kanal!");
    }

    await updateSupportPanel(message.channel);
  }
});

// 🔥 START
client.on('ready', async () => {
  console.log(`🔥 Bot online als ${client.user.tag}`);

  // TEAM AUTO
  const teamChannel = await client.channels.fetch(TEAM_CHANNEL_ID);
  if (teamChannel) {
    updateTeamMessage(teamChannel);
    setInterval(() => updateTeamMessage(teamChannel), 30000);
  }

  // SUPPORT AUTO
  const supportChannel = await client.channels.fetch(SUPPORT_CHANNEL_ID);
  if (supportChannel) {
    updateSupportPanel(supportChannel);
    setInterval(() => updateSupportPanel(supportChannel), 300000);
  }
});

// 🔑 TOKEN
client.login(process.env.TOKEN);