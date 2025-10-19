const { Client, GatewayIntentBits, Collection, REST, Routes, SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const cron = require('node-cron');
const Database = require('./database');
const { app, setDiscordClient } = require('./web-server');
require('dotenv').config();

// Add token verification
if (!process.env.DISCORD_TOKEN) {
  console.error('ERROR: DISCORD_TOKEN is not set in .env file');
  process.exit(1);
}

console.log('Bot token found, length:', process.env.DISCORD_TOKEN.length);
console.log('First 5 characters of token:', process.env.DISCORD_TOKEN.substring(0, 5));

// Color constants for embeds
const COLORS = {
  PRIMARY: '#3498db', // Pastel blue
  SUCCESS: '#2ecc71', // Pastel green
  ERROR: '#e74c3c',   // Soft red
  INFO: '#95a5a6'     // Neutral gray
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ]
});

// Initialize database
const db = new Database();

// Add client event logging
client.on('debug', console.log);
client.on('warn', console.log);
client.on('error', console.error);

// Define the commands we want to keep
const commands = [
  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show all available commands and their usage'),
  
  new SlashCommandBuilder()
    .setName('temprole')
    .setDescription('Assign a temporary role to a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles) // Only admins can use this
    .addUserOption(option => 
      option.setName('user')
        .setDescription('The user to assign the role to')
        .setRequired(true))
    .addRoleOption(option => 
      option.setName('role')
        .setDescription('The role to assign')
        .setRequired(true))
    .addStringOption(option => 
      option.setName('duration')
        .setDescription('Duration (e.g., 1d, 2h, 30m)')
        .setRequired(true)),
  
  new SlashCommandBuilder()
    .setName('removetemprole')
    .setDescription('Remove a temporary role from a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles) // Only admins can use this
    .addUserOption(option => 
      option.setName('user')
        .setDescription('The user to remove the role from')
        .setRequired(true))
    .addRoleOption(option => 
      option.setName('role')
        .setDescription('The role to remove')
        .setRequired(true)),
  
  new SlashCommandBuilder()
    .setName('listtemproles')
    .setDescription('List all active temporary roles in the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles), // Only admins can use this
  
  new SlashCommandBuilder()
    .setName('check_role')
    .setDescription('Check your temporary roles and their remaining time'),
  
  new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Send an announcement to users with specific role')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption(option =>
      option.setName('role')
        .setDescription('The role to send announcement to')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('message')
        .setDescription('The announcement message')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('title')
        .setDescription('The title of the announcement')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('color')
        .setDescription('The color of the announcement embed')
        .addChoices(
          { name: '🔵 Blue', value: 'PRIMARY' },
          { name: '🟢 Green', value: 'SUCCESS' },
          { name: '⚪ Gray', value: 'INFO' },
          { name: '🔴 Red', value: 'ERROR' }
        ))
    .addBooleanOption(option =>
      option.setName('ping')
        .setDescription('Whether to ping the role in the server')
        .setRequired(false)),
];

// Function to reset and register commands
async function resetAndRegisterCommands(client) {
  try {
    console.log('Started resetting application (/) commands...');
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    
    console.log('Bot application ID:', client.user.id);
    
    // First, remove all global commands
    console.log('Removing global commands...');
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: [] }
    );
    
    // Get all guilds the bot is in
    const guilds = client.guilds.cache;
    console.log(`Bot is in ${guilds.size} guilds:`, 
      Array.from(guilds.values()).map(g => `${g.name} (${g.id})`));
    
    // Register commands for each guild
    for (const [guildId, guild] of guilds) {
      console.log(`\nProcessing guild: ${guild.name} (${guildId})`);
      
      try {
        // Clear all guild commands first
        console.log(`Clearing all commands from ${guild.name}...`);
        await rest.put(
          Routes.applicationGuildCommands(client.user.id, guildId),
          { body: [] }
        );
        
        // Register new guild commands
        console.log(`Registering ${commands.length} commands for ${guild.name}...`);
        const registeredCommands = await rest.put(
          Routes.applicationGuildCommands(client.user.id, guildId),
          { body: commands }
        );
        
        console.log(`Successfully registered ${registeredCommands.length} commands for ${guild.name}:`,
          registeredCommands.map(cmd => cmd.name));
      } catch (error) {
        console.error(`Error processing guild ${guild.name}:`, error);
      }
    }

    console.log('\nFinished processing all guilds.');
    return true;
  } catch (error) {
    console.error('Error in resetAndRegisterCommands:', error);
    return false;
  }
}

// Update ready event
client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);
  console.log('Application ID:', client.user.id);
  
  // Initialize database
  try {
    await db.init();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }
  
  // Set Discord client for web server
  setDiscordClient(client);
  console.log('Discord client connected to web server');
  
  // Add guilds to database
  for (const [guildId, guild] of client.guilds.cache) {
    await db.addGuild(guildId, guild.name);
  }
  
  // Wait a moment for guilds to be available
  console.log('Waiting for guilds to be available...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Force reset and register commands
  console.log('Starting command registration process...');
  const success = await resetAndRegisterCommands(client);
  
  if (success) {
    console.log('Commands reset successfully!');
    
    // Verify final command state
    for (const [guildId, guild] of client.guilds.cache) {
      console.log(`\nVerifying final command state for ${guild.name}...`);
      const guildCommands = await guild.commands.fetch();
      
      if (guildCommands.size !== commands.length) {
        console.error(`Warning: Expected ${commands.length} commands but found ${guildCommands.size} in ${guild.name}`);
      }
      
      console.log('Current commands in guild:', 
        Array.from(guildCommands.values()).map(cmd => cmd.name));
    }
  } else {
    console.error('Failed to reset commands. Please check bot permissions.');
  }
});

// Update the command handler
client.on('interactionCreate', async interaction => {
  console.log('\nInteraction received:', {
    type: interaction.type,
    commandName: interaction.commandName,
    guild: interaction.guild?.name,
    guildId: interaction.guildId,
    user: interaction.user.tag,
    userId: interaction.user.id
  });

  if (!interaction.isChatInputCommand()) {
    console.log('Not a chat input command');
    return;
  }

  try {
    switch (interaction.commandName) {
      case 'help':
        console.log('Executing help command...');
        await handleHelp(interaction);
        break;
      case 'temprole':
        console.log('Executing temprole command...');
        await handleTempRole(interaction);
        break;
      case 'removetemprole':
        console.log('Executing removetemprole command...');
        await removeTempRole(interaction);
        break;
      case 'listtemproles':
        console.log('Executing listtemproles command...');
        await listTempRoles(interaction);
        break;
      case 'check_role':
        console.log('Executing check_role command...');
        await handleCheckRole(interaction);
        break;
      case 'announce':
        console.log('Executing announce command...');
        await handleAnnouncement(interaction);
        break;
      default:
        console.log(`Unknown command received: ${interaction.commandName}`);
        await interaction.reply({ 
          content: 'Unknown command. Use /help to see available commands.',
          ephemeral: true 
        });
    }
  } catch (error) {
    console.error('Error executing command:', error);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ 
        content: 'An error occurred while executing the command.',
        ephemeral: true 
      });
    }
  }
});

// Helper function to create styled embeds
function createEmbed(type = 'PRIMARY') {
  return new EmbedBuilder()
    .setColor(COLORS[type])
    .setFooter({ 
      text: '⏰ Bot Temporary Role V2 • © Benss TheTrader',
      iconURL: client.user.displayAvatarURL()
    })
    .setTimestamp();
}

// Helper function to send DM notifications
async function sendUserNotification(user, type, data) {
  try {
    console.log('Sending DM notification to:', user.tag);
    console.log('Notification type:', type);
    console.log('Data:', data);
    
    const embed = createEmbed(type);
    
    switch (type) {
      case 'SUCCESS':
        embed
          .setTitle('🎉 Temporary Role Added')
          .setDescription(`You have been given a temporary role in **${data.guild.name}**`)
          .addFields(
            { 
              name: '🎭 Role',
              value: `${data.role.name}`,
              inline: true
            },
            { 
              name: '⏳ Duration',
              value: data.duration,
              inline: true
            },
            { 
              name: '📅 Expires',
              value: `<t:${Math.floor(data.expiresAt.getTime() / 1000)}:R>`,
              inline: true
            },
            {
              name: '👮 Added By',
              value: data.addedBy,
              inline: true
            }
          );
        break;

      case 'ERROR':
        embed
          .setTitle('❌ Role Removed')
          .setDescription(`Your temporary role has been removed from **${data.guild.name}**`)
          .addFields(
            { 
              name: '🎭 Role',
              value: data.role.name,
              inline: true
            },
            { 
              name: '📝 Reason',
              value: data.reason || 'Manual removal by administrator',
              inline: true
            }
          );
        break;

      case 'INFO':
        embed
          .setTitle('⏰ Role Expired')
          .setDescription(`Your temporary role in **${data.guild.name}** has expired`)
          .addFields(
            { 
              name: '🎭 Role',
              value: data.role.name,
              inline: true
            }
          );
        break;
    }

    await user.send({ embeds: [embed] });
    console.log('DM sent successfully to:', user.tag);
    return true;
  } catch (error) {
    console.error('Failed to send DM to user:', error);
    console.error('Error details:', error.message);
    return false;
  }
}

// Handle temporary role assignment
async function handleTempRole(interaction) {
  await interaction.deferReply();
  
  try {
    const member = interaction.options.getMember('user');
    const role = interaction.options.getRole('role');
    const duration = parseDuration(interaction.options.getString('duration'));

    if (!duration) {
      const embed = createEmbed('ERROR')
        .setTitle('❌ Invalid Duration Format')
        .setDescription('Please use the following format:\n```\nd - for days\nh - for hours\nm - for minutes\n```\n**Example**: `1d`, `2h`, `30m`');
      
      return interaction.editReply({ embeds: [embed] });
    }

    const expiresAt = new Date(Date.now() + duration);

    // Add role to user
    await member.roles.add(role);

    // Store in database
    await db.addTempRole(
      member.id,
      interaction.guildId,
      role.id,
      role.name,
      member.user.tag,
      expiresAt.toISOString(),
      interaction.user.tag
    );

    // Add user to database
    await db.addUser(member.id, member.user.tag);

    // Send DM to user
    console.log('Attempting to send DM to user:', member.user.tag);
    const dmSent = await sendUserNotification(member.user, 'SUCCESS', {
      guild: interaction.guild,
      role: role,
      duration: interaction.options.getString('duration'),
      expiresAt: expiresAt,
      addedBy: interaction.user.tag
    });
    console.log('DM sent successfully:', dmSent);

    const embed = createEmbed('SUCCESS')
      .setTitle('✅ Temporary Role Added')
      .addFields(
        { name: '👤 User', value: `${member.user.tag}`, inline: true },
        { name: '🎭 Role', value: `${role.name}`, inline: true },
        { name: '⏳ Duration', value: `${interaction.options.getString('duration')}`, inline: true },
        { name: '📅 Expires', value: `<t:${Math.floor(expiresAt.getTime() / 1000)}:R>`, inline: true },
        { name: '📨 DM Status', value: dmSent ? '✅ Notification sent' : '❌ Could not send DM', inline: true }
      );

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    console.error('Error adding temporary role:', error);
    const embed = createEmbed('ERROR')
      .setTitle('❌ Error')
      .setDescription('An error occurred while adding the temporary role.');
    await interaction.editReply({ embeds: [embed] });
  }
}

// Handle temporary role removal
async function removeTempRole(interaction) {
  await interaction.deferReply();
  
  try {
    const member = interaction.options.getMember('user');
    const role = interaction.options.getRole('role');

    // Remove role from user
    await member.roles.remove(role);

    // Remove from database
    await db.removeTempRole(member.id, interaction.guildId, role.id);

    // Send DM to user
    const dmSent = await sendUserNotification(member.user, 'ERROR', {
      guild: interaction.guild,
      role: role,
      reason: 'Manual removal by administrator'
    });

    const embed = createEmbed('SUCCESS')
      .setTitle('✅ Role Removed')
      .addFields(
        { name: '👤 User', value: `${member.user.tag}`, inline: true },
        { name: '🎭 Role', value: `${role.name}`, inline: true },
        { name: '📨 DM Status', value: dmSent ? '✅ Notification sent' : '❌ Could not send DM', inline: true }
      );

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    console.error('Error removing temporary role:', error);
    const embed = createEmbed('ERROR')
      .setTitle('❌ Error')
      .setDescription('An error occurred while removing the temporary role.');
    await interaction.editReply({ embeds: [embed] });
  }
}

// List temporary roles
async function listTempRoles(interaction) {
  await interaction.deferReply();
  
  try {
    const roles = await db.getTempRoles(interaction.guildId);

    if (!roles || roles.length === 0) {
      const embed = createEmbed('INFO')
        .setTitle('📋 Temporary Roles')
        .setDescription('*No temporary roles are currently active.*');
      return interaction.editReply({ embeds: [embed] });
    }

    const roleList = await Promise.all(roles.map(async (entry) => {
      const member = await interaction.guild.members.fetch(entry.user_id);
      const role = await interaction.guild.roles.fetch(entry.role_id);
      const expiresAt = new Date(entry.expires_at);
      
      return {
        user: member.user.tag,
        role: role.name,
        expiresAt: expiresAt
      };
    }));

    const embed = createEmbed('PRIMARY')
      .setTitle('📋 Active Temporary Roles')
      .setDescription('Here are all active temporary roles in the server:');

    roleList.forEach((item, index) => {
      embed.addFields({
        name: `${index + 1}. ${item.user}`,
        value: `**Role**: ${item.role}\n**Expires**: <t:${Math.floor(item.expiresAt.getTime() / 1000)}:R>`
      });
    });

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    console.error('Error listing temporary roles:', error);
    const embed = createEmbed('ERROR')
      .setTitle('❌ Error')
      .setDescription('An error occurred while listing temporary roles.');
    await interaction.editReply({ embeds: [embed] });
  }
}

// Duration parser (e.g., "1d", "2h", "30m")
function parseDuration(duration) {
  const regex = /^(\d+)([dhm])$/;
  const match = duration.match(regex);
  
  if (!match) return null;
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  switch (unit) {
    case 'd': return value * 24 * 60 * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'm': return value * 60 * 1000;
    default: return null;
  }
}

// Check for expired roles every minute
cron.schedule('* * * * *', async () => {
  try {
    const expiredRoles = await db.getExpiredRoles();

    if (!expiredRoles || expiredRoles.length === 0) return;

    for (const entry of expiredRoles) {
      try {
        const guild = await client.guilds.fetch(entry.guild_id);
        const member = await guild.members.fetch(entry.user_id);
        const role = await guild.roles.fetch(entry.role_id);
        
        await member.roles.remove(entry.role_id);
        
        // Send DM to user about role expiration
        await sendUserNotification(member.user, 'INFO', {
          guild: guild,
          role: role
        });
        
        // Send notification to system channel
        const channel = guild.systemChannel || (await guild.channels.fetch(guild.publicUpdatesChannelId));
        if (channel) {
          const embed = createEmbed('INFO')
            .setTitle('⏰ Role Expired')
            .addFields(
              { name: '👤 User', value: member.user.tag, inline: true },
              { name: '🎭 Role', value: role.name, inline: true }
            );
          await channel.send({ embeds: [embed] });
        }
        
        await db.removeTempRole(entry.user_id, entry.guild_id, entry.role_id);
      } catch (err) {
        console.error(`Error processing expired role: ${err.message}`);
      }
    }
  } catch (error) {
    console.error('Error checking expired roles:', error);
  }
});

// Handle help command
async function handleHelp(interaction) {
  const mainEmbed = createEmbed('PRIMARY')
    .setTitle('🤖 Temporary Role Bot V2 - Help Center')
    .setDescription('*Welcome to the help center! Here\'s everything you need to know about using the bot.*\n\n© Benss TheTrader')
    .addFields({
      name: '📌 __Quick Start Guide__',
      value: 'This bot helps manage temporary roles in your server. Admins can assign time-limited roles to users, and users can check their role status.'
    });

  const adminEmbed = createEmbed('INFO')
    .setTitle('🛡️ Administrative Commands')
    .setDescription('*These commands are only available to server administrators*')
    .addFields(
      {
        name: '⚡ `/temprole`',
        value: `> Assign a temporary role to a user
> 
> **Usage:**
> \`/temprole user:@user role:@role duration:time\`
> 
> **Examples:**
> • \`/temprole user:@John role:@VIP duration:7d\`
> • \`/temprole user:@Sarah role:@Muted duration:2h\``,
        inline: false
      },
      {
        name: '🔄 `/removetemprole`',
        value: `> Remove a temporary role before expiration
> 
> **Usage:**
> \`/removetemprole user:@user role:@role\`
> 
> **Example:**
> • \`/removetemprole user:@John role:@VIP\``,
        inline: false
      },
      {
        name: '📋 `/listtemproles`',
        value: `> View all active temporary roles
> 
> **Usage:**
> \`/listtemproles\`
> 
> *Shows a list of all active temporary roles and their expiration times*`,
        inline: false
      },
      {
        name: '📢 `/announce`',
        value: `> Send an announcement to users with a specific role
> 
> **Usage:**
> \`/announce role:@role title:"Title" message:"Your message" color:color ping:true/false\`
> 
> **Options:**
> • \`role\`: The target role
> • \`title\`: Announcement title
> • \`message\`: The announcement content
> • \`color\`: Message color (optional)
> • \`ping\`: Whether to ping the role in the server (optional)
> 
> **Example:**
> • \`/announce role:@Member title:"Server Update" message:"New features added!"\``,
        inline: false
      }
    );

  const userEmbed = createEmbed('SUCCESS')
    .setTitle('👥 User Commands')
    .setDescription('*Commands available to all server members*')
    .addFields(
      {
        name: '🔍 `/check_role`',
        value: `> Check your active temporary roles
> 
> **Usage:**
> \`/check_role\`
> 
> *Shows your active temporary roles and when they expire*`,
        inline: false
      },
      {
        name: '❓ `/help`',
        value: `> Display this help message
> 
> **Usage:**
> \`/help\`
> 
> *Shows detailed information about all available commands*`,
        inline: false
      }
    );

  const durationEmbed = createEmbed('PRIMARY')
    .setTitle('⏱️ Duration Format Guide')
    .setDescription('*How to specify time durations in commands*')
    .addFields(
      {
        name: '📝 __Format Options__',
        value: `Use these formats when setting role durations:
        
**Days**: \`1d\`, \`7d\`, \`30d\`
**Hours**: \`1h\`, \`12h\`, \`24h\`
**Minutes**: \`30m\`, \`45m\`, \`60m\`

**Examples:**
• \`1d\` = 1 day
• \`12h\` = 12 hours
• \`30m\` = 30 minutes`
      },
      {
        name: '💡 __Tips__',
        value: `• You can only use one unit per duration
• Maximum duration depends on server settings
• Duration must be specified when adding roles`
      }
    );

  const webEmbed = createEmbed('SUCCESS')
    .setTitle('🌐 Web Dashboard')
    .setDescription('*Access the web dashboard for advanced management*')
    .addFields(
      {
        name: '🔗 Dashboard URL',
        value: 'http://localhost:3213',
        inline: false
      },
      {
        name: '✨ Features',
        value: `• View all guilds and roles
• Add/remove roles via web interface
• View role statistics
• Real-time dashboard updates`,
        inline: false
      }
    );

  // Send all embeds in a single message
  await interaction.reply({ 
    embeds: [mainEmbed, adminEmbed, userEmbed, durationEmbed, webEmbed],
    ephemeral: true 
  });
}

// Update handleCheckRole function to include more error handling and logging
async function handleCheckRole(interaction) {
  console.log('Starting handleCheckRole function...'); // Debug log
  console.log('User ID:', interaction.user.id);
  console.log('Guild ID:', interaction.guildId);
  
  await interaction.deferReply({ ephemeral: true });
  
  try {
    console.log('Fetching roles from database...'); // Debug log
    const roles = await db.getUserTempRoles(interaction.user.id, interaction.guildId);

    console.log('Roles fetched:', roles); // Debug log
    console.log('Total roles in database:', db.data.tempRoles.length);
    console.log('All roles:', db.data.tempRoles);

    if (!roles || roles.length === 0) {
      const embed = createEmbed('INFO')
        .setTitle('🔍 Your Temporary Roles')
        .setDescription('*You don\'t have any active temporary roles.*');
      return interaction.editReply({ embeds: [embed] });
    }

    const embed = createEmbed('PRIMARY')
      .setTitle('🔍 Your Temporary Roles')
      .setDescription('Here are your active temporary roles:');

    for (const entry of roles) {
      console.log('Processing role:', entry); // Debug log
      const role = await interaction.guild.roles.fetch(entry.role_id);
      const expiresAt = new Date(entry.expires_at);
      
      embed.addFields({
        name: `🎭 ${role.name}`,
        value: `Expires: <t:${Math.floor(expiresAt.getTime() / 1000)}:R>`
      });
    }

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    console.error('Error in handleCheckRole:', error); // Debug log
    const embed = createEmbed('ERROR')
      .setTitle('❌ Error')
      .setDescription('An error occurred while checking your roles. Please try again later.');
    await interaction.editReply({ embeds: [embed] });
  }
}

// Add the announcement handler function
async function handleAnnouncement(interaction) {
  await interaction.deferReply();

  try {
    const role = interaction.options.getRole('role');
    const message = interaction.options.getString('message');
    const title = interaction.options.getString('title');
    const color = interaction.options.getString('color') || 'PRIMARY';
    const shouldPing = interaction.options.getBoolean('ping') || false;

    // Get all members with the specified role
    const members = await interaction.guild.members.fetch();
    const membersWithRole = members.filter(member => member.roles.cache.has(role.id));

    if (membersWithRole.size === 0) {
      const embed = createEmbed('ERROR')
        .setTitle('❌ No Members Found')
        .setDescription(`No members were found with the role ${role.name}`);
      return interaction.editReply({ embeds: [embed] });
    }

    // Create the announcement embed
    const announcementEmbed = createEmbed(color)
      .setTitle(`📢 ${title}`)
      .setDescription(message)
      .addFields(
        { name: '🎭 Role', value: role.name, inline: true },
        { name: '👮 Announced By', value: interaction.user.tag, inline: true },
        { name: '📅 Date', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true }
      );

    // Send DM to each member
    let successCount = 0;
    let failCount = 0;
    const failedMembers = [];

    await Promise.all(membersWithRole.map(async member => {
      try {
        await member.send({ embeds: [announcementEmbed] });
        successCount++;
      } catch (error) {
        failCount++;
        failedMembers.push(member.user.tag);
      }
    }));

    // If ping is enabled, send the announcement to the channel as well
    if (shouldPing) {
      const channelEmbed = createEmbed(color)
        .setTitle(`📢 Announcement for ${role.name}`)
        .setDescription(message);
      
      await interaction.channel.send({ 
        content: role.toString(),
        embeds: [channelEmbed],
        allowedMentions: { roles: [role.id] }
      });
    }

    // Create response embed
    const responseEmbed = createEmbed('SUCCESS')
      .setTitle('📨 Announcement Sent')
      .addFields(
        { name: '📊 Statistics', value: `
• Total members: ${membersWithRole.size}
• Successfully sent: ${successCount}
• Failed to send: ${failCount}
        `, inline: false }
      );

    // Add failed members list if any
    if (failCount > 0) {
      responseEmbed.addFields({
        name: '❌ Failed to Send To',
        value: failedMembers.join('\n').substring(0, 1024) // Discord field value limit
      });
    }

    // Add preview field
    responseEmbed.addFields({
      name: '👀 Announcement Preview',
      value: `
**Title:** ${title}
**Message:** ${message}
**Role:** ${role.name}
${shouldPing ? '**Channel Ping:** Yes' : '**Channel Ping:** No'}
      `
    });

    await interaction.editReply({ embeds: [responseEmbed] });

  } catch (error) {
    console.error('Error sending announcement:', error);
    const embed = createEmbed('ERROR')
      .setTitle('❌ Error')
      .setDescription('An error occurred while sending the announcement.');
    await interaction.editReply({ embeds: [embed] });
  }
}

// Start the bot
client.login(process.env.DISCORD_TOKEN);
