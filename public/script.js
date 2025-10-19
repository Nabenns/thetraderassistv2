// Global variables
let currentGuildId = null;
let dashboardData = null;

// DOM elements
const elements = {
    // Stats
    totalGuilds: document.getElementById('totalGuilds'),
    totalUsers: document.getElementById('totalUsers'),
    activeRoles: document.getElementById('activeRoles'),
    expiredRoles: document.getElementById('expiredRoles'),
    
    // Guild selection
    guildSelect: document.getElementById('guildSelect'),
    refreshGuilds: document.getElementById('refreshGuilds'),
    
    // Add role form
    addRoleForm: document.getElementById('addRoleForm'),
    memberSelect: document.getElementById('memberSelect'),
    memberSearch: document.getElementById('memberSearch'),
    roleSelect: document.getElementById('roleSelect'),
    refreshMembers: document.getElementById('refreshMembers'),
    refreshRoles: document.getElementById('refreshRoles'),
    
    // Duration
    duration: document.getElementById('duration'),
    customDurationContainer: document.getElementById('customDurationContainer'),
    customDuration: document.getElementById('customDuration'),
    
    // Roles list
    rolesList: document.getElementById('rolesList'),
    refreshRoles: document.getElementById('refreshRoles'),
    
    // Stats
    roleStats: document.getElementById('roleStats'),
    refreshStats: document.getElementById('refreshStats'),
    
    // Loading
    loadingOverlay: document.getElementById('loadingOverlay'),
    toastContainer: document.getElementById('toastContainer')
};

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

// Initialize application
async function initializeApp() {
    showLoading();
    try {
        await loadDashboardData();
        await loadGuilds();
        hideLoading();
    } catch (error) {
        hideLoading();
        showToast('Failed to initialize dashboard', 'error');
        console.error('Initialization error:', error);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Guild selection
    elements.guildSelect.addEventListener('change', handleGuildChange);
    elements.refreshGuilds.addEventListener('click', loadGuilds);
    
    // Add role form
    elements.addRoleForm.addEventListener('submit', handleAddRole);
    elements.refreshMembers.addEventListener('click', loadMembers);
    elements.refreshRoles.addEventListener('click', loadDiscordRoles);
    
    // Member search
    elements.memberSearch.addEventListener('input', handleMemberSearch);
    
    // Duration handling
    elements.duration.addEventListener('change', handleDurationChange);
    
    // Refresh buttons
    elements.refreshRoles.addEventListener('click', loadRoles);
    elements.refreshStats.addEventListener('click', loadStats);
}

// Load dashboard data
async function loadDashboardData() {
    try {
        const response = await fetch('/api/dashboard');
        const result = await response.json();
        
        if (result.success) {
            dashboardData = result.data;
            updateDashboardStats();
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        throw error;
    }
}

// Update dashboard statistics
function updateDashboardStats() {
    if (dashboardData) {
        elements.totalGuilds.textContent = dashboardData.total_guilds || 0;
        elements.totalUsers.textContent = dashboardData.total_users || 0;
        elements.activeRoles.textContent = dashboardData.active_roles || 0;
        elements.expiredRoles.textContent = dashboardData.expired_roles || 0;
    }
}

// Load guilds
async function loadGuilds() {
    try {
        const response = await fetch('/api/guilds');
        const result = await response.json();
        
        if (result.success) {
            populateGuildSelect(result.data);
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error loading guilds:', error);
        showToast('Failed to load guilds', 'error');
    }
}

// Populate guild select dropdown
function populateGuildSelect(guilds) {
    elements.guildSelect.innerHTML = '<option value="">Choose a guild...</option>';
    
    guilds.forEach(guild => {
        const option = document.createElement('option');
        option.value = guild.guild_id;
        option.textContent = guild.guild_name;
        elements.guildSelect.appendChild(option);
    });
}

// Handle guild selection change
async function handleGuildChange(event) {
    currentGuildId = event.target.value;
    
    if (currentGuildId) {
        await Promise.all([
            loadRoles(),
            loadStats(),
            loadMembers(),
            loadDiscordRoles()
        ]);
    } else {
        clearRolesList();
        clearStatsList();
        clearMemberSelect();
        clearRoleSelect();
    }
}

// Load roles for selected guild
async function loadRoles() {
    if (!currentGuildId) return;
    
    try {
        const response = await fetch(`/api/roles/${currentGuildId}`);
        const result = await response.json();
        
        if (result.success) {
            displayRoles(result.data);
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error loading roles:', error);
        showToast('Failed to load roles', 'error');
    }
}

// Display roles in the list
function displayRoles(roles) {
    if (roles.length === 0) {
        elements.rolesList.innerHTML = `
            <div class="no-data">
                <i class="fas fa-info-circle"></i>
                <p>No active roles found for this guild</p>
            </div>
        `;
        return;
    }
    
    elements.rolesList.innerHTML = roles.map(role => {
        const expiresAt = new Date(role.expires_at);
        const now = new Date();
        const timeLeft = expiresAt - now;
        const isExpired = timeLeft <= 0;
        const isExpiringSoon = timeLeft <= 24 * 60 * 60 * 1000; // 24 hours
        
        let expiryClass = '';
        let expiryText = '';
        
        if (isExpired) {
            expiryClass = 'expired';
            expiryText = 'Expired';
        } else if (isExpiringSoon) {
            expiryClass = 'expiring-soon';
            expiryText = formatTimeLeft(timeLeft);
        } else {
            expiryText = formatTimeLeft(timeLeft);
        }
        
        return `
            <div class="role-item">
                <div class="role-info">
                    <h4>${role.role_name}</h4>
                    <p><strong>User:</strong> ${role.user_tag}</p>
                    <p><strong>Added by:</strong> ${role.added_by}</p>
                    <p><strong>Created:</strong> ${formatDate(role.created_at)}</p>
                </div>
                <div class="role-expiry ${expiryClass}">
                    <strong>${expiryText}</strong>
                </div>
                <div class="role-actions">
                    <button class="btn btn-danger" onclick="removeRole('${role.user_id}', '${role.role_id}')">
                        <i class="fas fa-trash"></i> Remove
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Load role statistics
async function loadStats() {
    if (!currentGuildId) return;
    
    try {
        const response = await fetch(`/api/roles/${currentGuildId}/stats`);
        const result = await response.json();
        
        if (result.success) {
            displayStats(result.data);
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
        showToast('Failed to load statistics', 'error');
    }
}

// Display role statistics
function displayStats(stats) {
    if (stats.length === 0) {
        elements.roleStats.innerHTML = `
            <div class="no-data">
                <i class="fas fa-info-circle"></i>
                <p>No role statistics available for this guild</p>
            </div>
        `;
        return;
    }
    
    elements.roleStats.innerHTML = stats.map(stat => `
        <div class="stat-item">
            <div class="stat-info">
                <h4>${stat.role_name}</h4>
                <p><strong>Earliest expiry:</strong> ${formatDate(stat.earliest_expiry)}</p>
                <p><strong>Latest expiry:</strong> ${formatDate(stat.latest_expiry)}</p>
            </div>
            <div class="stat-count">
                ${stat.count}
            </div>
        </div>
    `).join('');
}

// Load Discord members
async function loadMembers() {
    if (!currentGuildId) return;
    
    try {
        const response = await fetch(`/api/members/${currentGuildId}`);
        const result = await response.json();
        
        if (result.success) {
            populateMemberSelect(result.data);
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error loading members:', error);
        showToast('Failed to load members', 'error');
    }
}

// Load Discord roles
async function loadDiscordRoles() {
    if (!currentGuildId) return;
    
    try {
        const response = await fetch(`/api/discord-roles/${currentGuildId}`);
        const result = await response.json();
        
        if (result.success) {
            populateRoleSelect(result.data);
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error loading Discord roles:', error);
        showToast('Failed to load Discord roles', 'error');
    }
}

// Populate member select dropdown
function populateMemberSelect(members) {
    elements.memberSelect.innerHTML = '<option value="">Choose a member...</option>';
    
    // Sort members alphabetically by display name or username
    const sortedMembers = members.sort((a, b) => {
        const nameA = (a.displayName || a.username).toLowerCase();
        const nameB = (b.displayName || b.username).toLowerCase();
        return nameA.localeCompare(nameB);
    });
    
    sortedMembers.forEach(member => {
        const option = document.createElement('option');
        option.value = member.id;
        option.textContent = `${member.displayName || member.username} (${member.tag})`;
        option.dataset.userTag = member.tag;
        option.dataset.searchText = `${member.displayName || member.username} ${member.tag}`.toLowerCase();
        elements.memberSelect.appendChild(option);
    });
}

// Populate role select dropdown
function populateRoleSelect(roles) {
    elements.roleSelect.innerHTML = '<option value="">Choose a role...</option>';
    
    roles.forEach(role => {
        const option = document.createElement('option');
        option.value = role.id;
        option.textContent = role.name;
        option.dataset.roleName = role.name;
        option.style.color = role.color;
        elements.roleSelect.appendChild(option);
    });
}

// Handle add role form submission
async function handleAddRole(event) {
    event.preventDefault();
    
    if (!currentGuildId) {
        showToast('Please select a guild first', 'error');
        return;
    }
    
    const memberSelect = elements.memberSelect;
    const roleSelect = elements.roleSelect;
    const durationSelect = elements.duration;
    const customDuration = elements.customDuration;
    const addedBy = document.getElementById('addedBy').value;
    
    // Get duration value (either from dropdown or custom input)
    let duration;
    if (durationSelect.value === 'custom') {
        duration = customDuration.value;
        if (!duration) {
            showToast('Please enter a custom duration', 'error');
            return;
        }
    } else {
        duration = durationSelect.value;
    }
    
    // Get selected member and role data
    const selectedMember = memberSelect.options[memberSelect.selectedIndex];
    const selectedRole = roleSelect.options[roleSelect.selectedIndex];
    
    if (!selectedMember.value || !selectedRole.value) {
        showToast('Please select both a member and a role', 'error');
        return;
    }
    
    const roleData = {
        userId: selectedMember.value,
        guildId: currentGuildId,
        roleId: selectedRole.value,
        roleName: selectedRole.dataset.roleName,
        userTag: selectedMember.dataset.userTag,
        duration: duration,
        addedBy: addedBy
    };
    
    // Validate required fields
    if (!roleData.duration || !roleData.addedBy) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    showLoading();
    
    try {
        const response = await fetch('/api/roles/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(roleData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            let message = 'Role added successfully!';
            if (result.discordSuccess) {
                message += ' Discord role assigned and DM sent.';
            } else if (result.discordError) {
                message += ` (Discord error: ${result.discordError})`;
            } else {
                message += ' (Discord bot not available)';
            }
            
            showToast(message, 'success');
            resetAddRoleForm();
            await loadRoles();
            await loadStats();
            await loadDashboardData();
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error adding role:', error);
        showToast(`Failed to add role: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Remove role
async function removeRole(userId, roleId) {
    if (!currentGuildId) return;
    
    if (!confirm('Are you sure you want to remove this role?')) {
        return;
    }
    
    showLoading();
    
    try {
        const response = await fetch('/api/roles/remove', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId: userId,
                guildId: currentGuildId,
                roleId: roleId
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            let message = 'Role removed successfully!';
            if (result.discordSuccess) {
                message += ' Discord role removed and DM sent.';
            } else if (result.discordError) {
                message += ` (Discord error: ${result.discordError})`;
            } else {
                message += ' (Discord bot not available)';
            }
            
            showToast(message, 'success');
            await loadRoles();
            await loadStats();
            await loadDashboardData();
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error removing role:', error);
        showToast(`Failed to remove role: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Clear roles list
function clearRolesList() {
    elements.rolesList.innerHTML = `
        <div class="no-data">
            <i class="fas fa-info-circle"></i>
            <p>Select a guild to view active roles</p>
        </div>
    `;
}

// Clear stats list
function clearStatsList() {
    elements.roleStats.innerHTML = `
        <div class="no-data">
            <i class="fas fa-info-circle"></i>
            <p>Select a guild to view role statistics</p>
        </div>
    `;
}

// Clear member select
function clearMemberSelect() {
    elements.memberSelect.innerHTML = '<option value="">Choose a member...</option>';
}

// Clear role select
function clearRoleSelect() {
    elements.roleSelect.innerHTML = '<option value="">Choose a role...</option>';
}

// Handle member search
function handleMemberSearch(event) {
    const searchTerm = event.target.value.toLowerCase();
    const options = elements.memberSelect.querySelectorAll('option');
    
    options.forEach(option => {
        if (option.value === '') return; // Skip the first "Choose a member..." option
        
        const searchText = option.dataset.searchText || '';
        if (searchText.includes(searchTerm)) {
            option.style.display = 'block';
        } else {
            option.style.display = 'none';
        }
    });
}

// Handle duration change
function handleDurationChange(event) {
    const selectedValue = event.target.value;
    
    if (selectedValue === 'custom') {
        elements.customDurationContainer.style.display = 'block';
        elements.customDuration.required = true;
    } else {
        elements.customDurationContainer.style.display = 'none';
        elements.customDuration.required = false;
    }
}

// Reset add role form
function resetAddRoleForm() {
    elements.addRoleForm.reset();
    elements.memberSearch.value = '';
    elements.customDurationContainer.style.display = 'none';
    elements.customDuration.required = false;
    
    // Reset member search visibility
    const options = elements.memberSelect.querySelectorAll('option');
    options.forEach(option => {
        option.style.display = 'block';
    });
}

// Utility functions
function formatDate(dateString) {
    return new Date(dateString).toLocaleString();
}

function formatTimeLeft(milliseconds) {
    const days = Math.floor(milliseconds / (1000 * 60 * 60 * 24));
    const hours = Math.floor((milliseconds % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) {
        return `${days}d ${hours}h`;
    } else if (hours > 0) {
        return `${hours}h ${minutes}m`;
    } else {
        return `${minutes}m`;
    }
}

// Loading overlay functions
function showLoading() {
    elements.loadingOverlay.classList.add('show');
}

function hideLoading() {
    elements.loadingOverlay.classList.remove('show');
}

// Toast notification functions
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Remove toast after 5 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}
