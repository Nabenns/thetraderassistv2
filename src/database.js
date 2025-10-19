const fs = require('fs-extra');
const path = require('path');

class Database {
  constructor() {
    this.dataPath = path.join(__dirname, '..', 'database');
    this.tempRolesFile = path.join(this.dataPath, 'temp_roles.json');
    this.guildsFile = path.join(this.dataPath, 'guilds.json');
    this.usersFile = path.join(this.dataPath, 'users.json');
    this.data = {
      tempRoles: [],
      guilds: [],
      users: []
    };
  }

  // Initialize database
  async init() {
    try {
      // Create database directory if it doesn't exist
      await fs.ensureDir(this.dataPath);
      
      // Load existing data or create new files
      await this.loadData();
      console.log('Connected to JSON database');
      return true;
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  // Load data from JSON files
  async loadData() {
    try {
      // Load temp roles
      if (await fs.pathExists(this.tempRolesFile)) {
        this.data.tempRoles = await fs.readJson(this.tempRolesFile);
      } else {
        this.data.tempRoles = [];
        await fs.writeJson(this.tempRolesFile, this.data.tempRoles);
      }

      // Load guilds
      if (await fs.pathExists(this.guildsFile)) {
        this.data.guilds = await fs.readJson(this.guildsFile);
      } else {
        this.data.guilds = [];
        await fs.writeJson(this.guildsFile, this.data.guilds);
      }

      // Load users
      if (await fs.pathExists(this.usersFile)) {
        this.data.users = await fs.readJson(this.usersFile);
      } else {
        this.data.users = [];
        await fs.writeJson(this.usersFile, this.data.users);
      }

      console.log('Database files loaded successfully');
    } catch (error) {
      console.error('Error loading data:', error);
      throw error;
    }
  }

  // Save data to JSON files
  async saveData() {
    try {
      await fs.writeJson(this.tempRolesFile, this.data.tempRoles, { spaces: 2 });
      await fs.writeJson(this.guildsFile, this.data.guilds, { spaces: 2 });
      await fs.writeJson(this.usersFile, this.data.users, { spaces: 2 });
    } catch (error) {
      console.error('Error saving data:', error);
      throw error;
    }
  }

  // Add temporary role
  async addTempRole(userId, guildId, roleId, roleName, userTag, expiresAt, addedBy) {
    try {
      const newRole = {
        id: Date.now() + Math.random(), // Simple ID generation
        user_id: userId,
        guild_id: guildId,
        role_id: roleId,
        role_name: roleName,
        user_tag: userTag,
        expires_at: expiresAt,
        created_at: new Date().toISOString(),
        added_by: addedBy
      };

      // Remove existing role if exists
      this.data.tempRoles = this.data.tempRoles.filter(role => 
        !(role.user_id === userId && role.guild_id === guildId && role.role_id === roleId)
      );

      // Add new role
      this.data.tempRoles.push(newRole);
      await this.saveData();
      
      return { id: newRole.id };
    } catch (error) {
      console.error('Error adding temp role:', error);
      throw error;
    }
  }

  // Remove temporary role
  async removeTempRole(userId, guildId, roleId) {
    try {
      const initialLength = this.data.tempRoles.length;
      this.data.tempRoles = this.data.tempRoles.filter(role => 
        !(role.user_id === userId && role.guild_id === guildId && role.role_id === roleId)
      );
      
      await this.saveData();
      return { changes: initialLength - this.data.tempRoles.length };
    } catch (error) {
      console.error('Error removing temp role:', error);
      throw error;
    }
  }

  // Get all temporary roles for a guild
  async getTempRoles(guildId) {
    try {
      return this.data.tempRoles
        .filter(role => role.guild_id === guildId)
        .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at));
    } catch (error) {
      console.error('Error getting temp roles:', error);
      throw error;
    }
  }

  // Get user's temporary roles
  async getUserTempRoles(userId, guildId) {
    try {
      return this.data.tempRoles
        .filter(role => role.user_id === userId && role.guild_id === guildId)
        .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at));
    } catch (error) {
      console.error('Error getting user temp roles:', error);
      throw error;
    }
  }

  // Get expired roles
  async getExpiredRoles() {
    try {
      const now = new Date();
      return this.data.tempRoles
        .filter(role => new Date(role.expires_at) <= now)
        .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at));
    } catch (error) {
      console.error('Error getting expired roles:', error);
      throw error;
    }
  }

  // Get role statistics
  async getRoleStats(guildId) {
    try {
      const guildRoles = this.data.tempRoles.filter(role => role.guild_id === guildId);
      const stats = {};
      
      guildRoles.forEach(role => {
        if (!stats[role.role_name]) {
          stats[role.role_name] = {
            role_name: role.role_name,
            count: 0,
            earliest_expiry: role.expires_at,
            latest_expiry: role.expires_at
          };
        }
        
        stats[role.role_name].count++;
        if (new Date(role.expires_at) < new Date(stats[role.role_name].earliest_expiry)) {
          stats[role.role_name].earliest_expiry = role.expires_at;
        }
        if (new Date(role.expires_at) > new Date(stats[role.role_name].latest_expiry)) {
          stats[role.role_name].latest_expiry = role.expires_at;
        }
      });

      return Object.values(stats).sort((a, b) => b.count - a.count);
    } catch (error) {
      console.error('Error getting role stats:', error);
      throw error;
    }
  }

  // Get all guilds
  async getGuilds() {
    try {
      return this.data.guilds.sort((a, b) => a.guild_name.localeCompare(b.guild_name));
    } catch (error) {
      console.error('Error getting guilds:', error);
      throw error;
    }
  }

  // Add guild
  async addGuild(guildId, guildName) {
    try {
      // Remove existing guild if exists
      this.data.guilds = this.data.guilds.filter(guild => guild.guild_id !== guildId);
      
      // Add new guild
      this.data.guilds.push({
        guild_id: guildId,
        guild_name: guildName,
        bot_joined_at: new Date().toISOString()
      });
      
      await this.saveData();
      return { id: guildId };
    } catch (error) {
      console.error('Error adding guild:', error);
      throw error;
    }
  }

  // Add user
  async addUser(userId, userTag) {
    try {
      // Remove existing user if exists
      this.data.users = this.data.users.filter(user => user.user_id !== userId);
      
      // Add new user
      this.data.users.push({
        user_id: userId,
        user_tag: userTag,
        first_seen: new Date().toISOString()
      });
      
      await this.saveData();
      return { id: userId };
    } catch (error) {
      console.error('Error adding user:', error);
      throw error;
    }
  }

  // Get dashboard data
  async getDashboardData() {
    try {
      const now = new Date();
      const activeRoles = this.data.tempRoles.filter(role => new Date(role.expires_at) > now);
      const expiredRoles = this.data.tempRoles.filter(role => new Date(role.expires_at) <= now);
      
      return {
        total_roles: this.data.tempRoles.length,
        active_roles: activeRoles.length,
        expired_roles: expiredRoles.length,
        total_guilds: this.data.guilds.length,
        total_users: this.data.users.length
      };
    } catch (error) {
      console.error('Error getting dashboard data:', error);
      throw error;
    }
  }

  // Close database connection (no-op for JSON)
  close() {
    console.log('JSON database connection closed');
  }
}

module.exports = Database;
