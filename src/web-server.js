const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');
const Database = require('./database');

const app = express();
const PORT = 3213;

// Initialize database
const db = new Database();

// Store Discord client reference
let discordClient = null;

// Function to set Discord client
function setDiscordClient(client) {
  discordClient = client;
}

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Initialize database on startup
db.init().then(() => {
  console.log('Database initialized successfully');
}).catch(err => {
  console.error('Failed to initialize database:', err);
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// API Routes
app.get('/api/dashboard', async (req, res) => {
  try {
    const data = await db.getDashboardData();
    res.json({ success: true, data });
  } catch (error) {
    console.error('Error getting dashboard data:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/guilds', async (req, res) => {
  try {
    const guilds = await db.getGuilds();
    res.json({ success: true, data: guilds });
  } catch (error) {
    console.error('Error getting guilds:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/roles/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    const roles = await db.getTempRoles(guildId);
    res.json({ success: true, data: roles });
  } catch (error) {
    console.error('Error getting roles:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Discord members from a guild
app.get('/api/members/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    
    if (!discordClient) {
      return res.status(500).json({ success: false, error: 'Discord client not available' });
    }
    
    const guild = await discordClient.guilds.fetch(guildId);
    if (!guild) {
      return res.status(404).json({ success: false, error: 'Guild not found' });
    }
    
    // Fetch all members
    await guild.members.fetch();
    const members = guild.members.cache.map(member => ({
      id: member.id,
      username: member.user.username,
      discriminator: member.user.discriminator,
      tag: member.user.tag,
      displayName: member.displayName,
      avatar: member.user.displayAvatarURL()
    }));
    
    res.json({ success: true, data: members });
  } catch (error) {
    console.error('Error getting members:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Discord roles from a guild
app.get('/api/discord-roles/:guildId', async (req, res) => {
  try {
    const { guildId } = req.params;
    
    if (!discordClient) {
      return res.status(500).json({ success: false, error: 'Discord client not available' });
    }
    
    const guild = await discordClient.guilds.fetch(guildId);
    if (!guild) {
      return res.status(404).json({ success: false, error: 'Guild not found' });
    }
    
    const roles = guild.roles.cache
      .filter(role => !role.managed && role.name !== '@everyone')
      .map(role => ({
        id: role.id,
        name: role.name,
        color: role.hexColor,
        position: role.position
      }))
      .sort((a, b) => b.position - a.position);
    
    res.json({ success: true, data: roles });
  } catch (error) {
    console.error('Error getting Discord roles:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/roles/:guildId/stats', async (req, res) => {
  try {
    const { guildId } = req.params;
    const stats = await db.getRoleStats(guildId);
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error getting role stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/roles/add', async (req, res) => {
  try {
    const { userId, guildId, roleId, roleName, userTag, duration, addedBy } = req.body;
    
    // Parse duration (e.g., "1d", "2h", "30m")
    const durationMs = parseDuration(duration);
    if (!durationMs) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid duration format. Use format like: 1d, 2h, 30m' 
      });
    }
    
    const expiresAt = new Date(Date.now() + durationMs).toISOString();
    
    // Add to database
    await db.addTempRole(userId, guildId, roleId, roleName, userTag, expiresAt, addedBy);
    await db.addUser(userId, userTag);
    
    // Try to add role via Discord bot if available
    let discordSuccess = false;
    let discordError = null;
    
    if (discordClient) {
      try {
        console.log('Attempting to add role via Discord bot...');
        const guild = await discordClient.guilds.fetch(guildId);
        const member = await guild.members.fetch(userId);
        const role = await guild.roles.fetch(roleId);
        
        // Add role to user
        await member.roles.add(role);
        console.log('Role added successfully via Discord bot');
        
        // Send DM notification
        try {
          const dmEmbed = {
            title: '🎉 Temporary Role Added',
            description: `You have been given a temporary role in **${guild.name}**`,
            color: 0x2ecc71,
            fields: [
              { name: '🎭 Role', value: roleName, inline: true },
              { name: '⏳ Duration', value: duration, inline: true },
              { name: '📅 Expires', value: `<t:${Math.floor(new Date(expiresAt).getTime() / 1000)}:R>`, inline: true },
              { name: '👮 Added By', value: addedBy, inline: true }
            ],
            footer: { text: '⏰ Bot Temporary Role V2 • © Benss TheTrader' },
            timestamp: new Date().toISOString()
          };
          
          await member.user.send({ embeds: [dmEmbed] });
          console.log('DM sent successfully to:', userTag);
        } catch (dmError) {
          console.error('Failed to send DM:', dmError.message);
        }
        
        discordSuccess = true;
      } catch (discordErr) {
        console.error('Discord bot error:', discordErr.message);
        discordError = discordErr.message;
      }
    } else {
      console.log('Discord client not available');
    }
    
    res.json({ 
      success: true, 
      message: 'Role added successfully',
      discordSuccess: discordSuccess,
      discordError: discordError
    });
  } catch (error) {
    console.error('Error adding role:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/roles/remove', async (req, res) => {
  try {
    const { userId, guildId, roleId } = req.body;
    
    const result = await db.removeTempRole(userId, guildId, roleId);
    
    if (result.changes === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Role not found' 
      });
    }
    
    // Try to remove role via Discord bot if available
    let discordSuccess = false;
    let discordError = null;
    
    if (discordClient) {
      try {
        console.log('Attempting to remove role via Discord bot...');
        const guild = await discordClient.guilds.fetch(guildId);
        const member = await guild.members.fetch(userId);
        const role = await guild.roles.fetch(roleId);
        
        // Remove role from user
        await member.roles.remove(role);
        console.log('Role removed successfully via Discord bot');
        
        // Send DM notification
        try {
          const dmEmbed = {
            title: '❌ Role Removed',
            description: `Your temporary role has been removed from **${guild.name}**`,
            color: 0xe74c3c,
            fields: [
              { name: '🎭 Role', value: role.name, inline: true },
              { name: '📝 Reason', value: 'Manual removal by administrator', inline: true }
            ],
            footer: { text: '⏰ Bot Temporary Role V2 • © Benss TheTrader' },
            timestamp: new Date().toISOString()
          };
          
          await member.user.send({ embeds: [dmEmbed] });
          console.log('DM sent successfully to:', member.user.tag);
        } catch (dmError) {
          console.error('Failed to send DM:', dmError.message);
        }
        
        discordSuccess = true;
      } catch (discordErr) {
        console.error('Discord bot error:', discordErr.message);
        discordError = discordErr.message;
      }
    } else {
      console.log('Discord client not available');
    }
    
    res.json({ 
      success: true, 
      message: 'Role removed successfully',
      discordSuccess: discordSuccess,
      discordError: discordError
    });
  } catch (error) {
    console.error('Error removing role:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Duration parser helper function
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

// Start server with error handling
const server = app.listen(PORT, () => {
  console.log(`🌐 Web server running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard available at http://localhost:${PORT}`);
});

// Handle port already in use error
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use!`);
    console.error('Please stop the existing process or use a different port.');
    console.error('\nTo stop existing processes:');
    console.error('1. Run: pm2 stop temprole-v2-web');
    console.error('2. Or run: stop.bat');
    console.error('3. Or find and kill the process using port 3213');
    process.exit(1);
  } else {
    console.error('❌ Server error:', err);
    process.exit(1);
  }
});

module.exports = { app, setDiscordClient };