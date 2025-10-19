# Discord Temporary Role Bot V2

A Discord bot for managing temporary roles with local JSON database and web dashboard interface.

[![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?style=for-the-badge&logo=github)](https://github.com/Nabenns/thetraderassistv2)
[![Discord.js](https://img.shields.io/badge/Discord.js-v14.14.1-blue?style=for-the-badge&logo=discord)](https://discord.js.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Latest-green?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-v4.18.2-black?style=for-the-badge&logo=express)](https://expressjs.com/)

## 🚀 Features

### Discord Bot Features
- Assign temporary roles to users with custom duration
- Automatic role removal when duration expires
- List all active temporary roles
- Check remaining time for temporary roles
- Send announcements to users with specific roles
- Rich embed notifications with DM support

### Web Dashboard Features
- **Real-time Dashboard**: View statistics and active roles
- **Guild Management**: Select and manage different Discord servers
- **Role Management**: Add/remove temporary roles via web interface
- **Statistics**: View role usage statistics and analytics
- **Responsive Design**: Modern UI that works on all devices

### Database Features
- **Local JSON Database**: No external database required
- **Automatic Backup**: Data stored in JSON files
- **Fast Performance**: In-memory operations with file persistence
- **Easy Migration**: Simple JSON format for data portability

## 🛠️ Technology Stack

- **Discord.js v14.14.1** - Discord bot framework
- **Express.js** - Web server framework
- **JSON Database** - Local file-based database
- **Node-cron** - Scheduled task management
- **PM2** - Process management
- **Modern CSS** - Responsive web interface

## 📦 Installation

### First Time Setup
1. Clone this repository
2. Double click `setup.bat` to install required dependencies
3. Edit the `.env` file with your Discord Bot Token

### Environment Variables
Create a `.env` file with:
```
DISCORD_TOKEN=your_discord_bot_token
```

**Note**: This version uses local JSON database. No external database (Supabase) required!

## 🚀 Running the Application

### Start Services
- Double click `start.bat` to run both bot and web server
- The bot will run in the background using PM2
- Web dashboard will be available at `http://localhost:3213`

### Stop Services
- Double click `stop.bat` to stop all services
- Or use PM2 commands: `pm2 stop temprole-v2-bot` and `pm2 stop temprole-v2-web`

## 🤖 Bot Commands

### Admin Commands (Require Manage Roles permission)
- `/help` - Show all available commands
- `/temprole` - Assign a temporary role (Admin only)
- `/removetemprole` - Remove a temporary role (Admin only)
- `/listtemproles` - List all active temporary roles (Admin only)
- `/announce` - Send announcement to users with specific role (Admin only)

### User Commands
- `/check_role` - Check your temporary roles and remaining time

## 🌐 Web Dashboard

### Dashboard Features
- **Statistics Overview**: Total guilds, users, active/expired roles
- **Guild Selection**: Choose which Discord server to manage
- **Add Roles**: Web form to add temporary roles
- **View Active Roles**: List all active roles with expiry times
- **Role Statistics**: Analytics on role usage
- **Real-time Updates**: Live data refresh

### Dashboard URL
```
http://localhost:3213
```

## ⏱️ Duration Format

Use these formats when setting role durations:
- **Days**: `1d`, `7d`, `30d`
- **Hours**: `1h`, `12h`, `24h`
- **Minutes**: `30m`, `45m`, `60m`

## 📊 Database Structure

### JSON Files
- `database/temp_roles.json` - Temporary roles data
- `database/guilds.json` - Guild information
- `database/users.json` - User information

### Data Schema
```json
{
  "temp_roles": [
    {
      "id": "unique_id",
      "user_id": "discord_user_id",
      "guild_id": "discord_guild_id",
      "role_id": "discord_role_id",
      "role_name": "Role Name",
      "user_tag": "Username#1234",
      "expires_at": "2024-01-01T00:00:00.000Z",
      "created_at": "2024-01-01T00:00:00.000Z",
      "added_by": "Admin#1234"
    }
  ]
}
```

## 🔧 Management Commands

### PM2 Commands
```bash
# Monitor services
pm2 monit

# View logs
pm2 logs

# Restart services
pm2 restart temprole-v2-bot
pm2 restart temprole-v2-web

# Stop services
pm2 stop temprole-v2-bot
pm2 stop temprole-v2-web

# Delete services
pm2 delete temprole-v2-bot
pm2 delete temprole-v2-web
```

## 🎨 Web Interface Features

### Modern UI Design
- **Gradient Backgrounds**: Beautiful color schemes
- **Card-based Layout**: Clean and organized interface
- **Responsive Design**: Works on desktop and mobile
- **Loading States**: Smooth loading animations
- **Toast Notifications**: Real-time feedback
- **Interactive Elements**: Hover effects and transitions

### Dashboard Sections
1. **Statistics Cards**: Overview of system metrics
2. **Guild Selector**: Choose Discord server to manage
3. **Add Role Form**: Web form for adding temporary roles
4. **Active Roles List**: View and manage current roles
5. **Role Statistics**: Analytics and usage data

## 🔒 Security Features

- **Permission Checks**: Admin-only commands
- **Input Validation**: Form validation and sanitization
- **Error Handling**: Comprehensive error management
- **Rate Limiting**: Built-in protection against abuse
- **Data Validation**: JSON schema validation

## 📈 Performance Features

- **In-Memory Operations**: Fast database operations
- **Automatic Cleanup**: Expired role removal
- **Efficient Queries**: Optimized data retrieval
- **Background Processing**: Non-blocking operations
- **Resource Management**: Memory and CPU optimization

## 🚀 Deployment

### Production Setup
1. Install dependencies: `npm install`
2. Configure environment variables
3. Start services: `pm2 start src/index.js --name "temprole-v2-bot"`
4. Start web server: `pm2 start src/web-server.js --name "temprole-v2-web"`
5. Access dashboard at `http://localhost:3213`

### Monitoring
- Use `pm2 monit` for real-time monitoring
- Check logs with `pm2 logs`
- Monitor system resources and performance

## 🤝 Support

For support and questions:
- Check the help command: `/help`
- Review the web dashboard documentation
- Check PM2 logs for error messages

## 📄 License

© 2024 Benss TheTrader - Temprole V2

## 🔗 GitHub Repository

**Repository**: [https://github.com/Nabenns/thetraderassistv2](https://github.com/Nabenns/thetraderassistv2)

### Git Commands

```bash
# Initial setup (first time only)
git-setup.bat

# Push changes to GitHub
git-push.bat

# Check git status
git-status.bat
```

### Repository Structure

```
temprolev2/
├── src/                    # Source code
│   ├── index.js           # Discord bot
│   ├── web-server.js      # Web server
│   └── database.js        # JSON database
├── public/                # Web dashboard
│   ├── index.html         # Dashboard UI
│   ├── style.css          # Styling
│   └── script.js          # Frontend logic
├── database/              # JSON database files
├── *.bat                  # Windows batch scripts
└── README.md              # Documentation
```

---

**Note**: This is a local database version. All data is stored in JSON files in the `database/` directory. Make sure to backup this directory regularly.
