// Map raw PermissionFlagsBits names to human-readable labels
const fs = require('fs');
const path = require('path');
const PERM_LABELS = {
    Administrator: 'Administrator',
    ManageGuild: 'Manage Server',
    ManageChannels: 'Manage Channels',
    ManageRoles: 'Manage Roles',
    ManageMessages: 'Manage Messages',
    ManageWebhooks: 'Manage Webhooks',
    ManageNicknames: 'Manage Nicknames',
    KickMembers: 'Kick Members',
    BanMembers: 'Ban Members',
    MuteMembers: 'Mute Members',
    DeafenMembers: 'Deafen Members',
    MoveMembers: 'Move Members',
    ViewAuditLog: 'View Audit Log',
    ModerateMembers: 'Timeout Members',
    SendMessages: 'Send Messages',
    EmbedLinks: 'Embed Links',
    AttachFiles: 'Attach Files',
    MentionEveryone: 'Mention Everyone',
};

function formatPerm(raw) {
    return PERM_LABELS[raw] || raw.replace(/([A-Z])/g, ' $1').trim();
}

function buildCallout(name, description, category) {
    if (category.toLowerCase() === 'security' || category.toLowerCase() === 'antinuke') {
        return `Revanant must be ranked above any target user in the role hierarchy for this command to execute correctly. Verify bot role placement before use.`;
    }
    if (category.toLowerCase() === 'moderation') {
        return `This action is logged to the audit channel if one is configured. Ensure Revanant has the required permissions listed above before use.`;
    }
    if (category.toLowerCase() === 'management') {
        return `Configuration changes made here are applied immediately. Review current settings with \`/${name}\` before making modifications.`;
    }
    return `Ensure Revanant has the permissions listed above before running this command.`;
}

function buildDoc(cmd, categoryName) {
    const permBadges = cmd.permissions.length > 0
        ? cmd.permissions.map(p => `[!badge variant="ghost" text="${formatPerm(p)}"]`).join(' ')
        : '\`None\`';

    const aliasBadges = cmd.aliases.length > 0
        ? cmd.aliases.map(a => `[!badge variant="secondary" text="${a}"]`).join(' ')
        : '\`None\`';

    const callout = buildCallout(cmd.name, cmd.description, categoryName);

    const categoryIcon = {
        Security: 'shield',
        Antinuke: 'shield',
        Moderation: 'law',
        Management: 'gear',
        Entertainment: 'unmute',
        Social: 'people',
        General: 'terminal',
    }[categoryName] || 'terminal';

    return `---
label: "${cmd.name}"
icon: ${categoryIcon}
title: "-${cmd.name}"
---

# -${cmd.name}

${cmd.description}

---

### Command Details

| Property | Value |
|---|---|
| **Category** | ${categoryName} |
| **Required Permissions** | ${permBadges} |
| **Aliases** | ${aliasBadges} |

---

### Usage

\`\`\`
-${cmd.usage}
\`\`\`

### Example

\`\`\`
-${cmd.name}
\`\`\`

---

!!! warning Permissions Notice
${callout}
!!!
`;
}

const COMMANDS_DIR = path.join(__dirname, '../../commands');
const DOCS_DIR = path.join(__dirname, '../docs');
const COMMANDS_DOCS_DIR = path.join(DOCS_DIR, '2-commands');

function traverse(dir, category = '') {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir);

    const categoryName = category
        ? category.charAt(0).toUpperCase() + category.slice(1)
        : 'General';

    const categoryPath = path.join(COMMANDS_DOCS_DIR, categoryName);
    if (!fs.existsSync(categoryPath)) fs.mkdirSync(categoryPath, { recursive: true });

    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            traverse(fullPath, item);
            continue;
        }

        if (!item.endsWith('.js')) continue;

        try {
            const content = fs.readFileSync(fullPath, 'utf8');
            const commandsFound = [];

            const nameMatch = content.match(/name:\s*['"`](.*?)['"`]/);
            const descMatch = content.match(/description:\s*['"`](.*?)['"`]/);
            const permMatch = content.match(/permissions:\s*\[([\s\S]*?)\]/);
            const aliasMatch = content.match(/aliases:\s*\[([\s\S]*?)\]/);
            const usageInCode = content.match(/Usage:\s*[`'"](.*?)[`'"]/i);

            if (nameMatch) {
                const perms = permMatch
                    ? permMatch[1]
                        .split(',')
                        .map(p => p.trim().replace(/['"`]/g, '').replace('PermissionFlagsBits.', ''))
                        .filter(p => p && !p.startsWith('//'))
                    : [];

                const aliases = aliasMatch
                    ? aliasMatch[1]
                        .split(',')
                        .map(a => a.trim().replace(/['"`]/g, ''))
                        .filter(a => a && !a.startsWith('//'))
                    : [];

                commandsFound.push({
                    name: nameMatch[1],
                    description: descMatch ? descMatch[1] : 'No description provided.',
                    permissions: perms,
                    aliases,
                    usage: usageInCode
                        ? usageInCode[1].replace(/^[-/]/, '')
                        : `${nameMatch[1]} [args]`,
                });
            }

            // Handle COMMAND_MAP subcommands
            if (content.includes('COMMAND_MAP')) {
                const mapMatch = content.match(/const\s+COMMAND_MAP\s*=\s*\{([\s\S]*?)\};/);
                if (mapMatch) {
                    const keys = mapMatch[1].match(/['"`](.*?)['"`]/g);
                    if (keys) {
                        keys.forEach(k => {
                            const kName = k.replace(/['"`]/g, '');
                            if (kName.includes(' ')) return;
                            if (!commandsFound.find(c => c.name === kName)) {
                                commandsFound.push({
                                    name: kName,
                                    description: `Subcommand of \`-${nameMatch?.[1] || item.replace('.js', '')}\`. See parent command for full details.`,
                                    permissions: [],
                                    aliases: [],
                                    usage: `${kName} [args]`,
                                });
                            }
                        });
                    }
                }
            }

            commandsFound.forEach(cmd => {
                const mdContent = buildDoc(cmd, categoryName);
                const fileName = `${cmd.name.replace(/[^\w-]/g, '_')}.md`;
                fs.writeFileSync(path.join(categoryPath, fileName), mdContent);
            });

        } catch (_) {}
    }
}

if (fs.existsSync(COMMANDS_DOCS_DIR)) {
    fs.rmSync(COMMANDS_DOCS_DIR, { recursive: true, force: true });
}
fs.mkdirSync(COMMANDS_DOCS_DIR, { recursive: true });

fs.writeFileSync(path.join(COMMANDS_DOCS_DIR, 'index.md'), `---
title: Commands
order: 3
icon: terminal
---

# Command Reference

Browse all the powerful commands Revanant has to offer, organized by category. Pick a category from the sidebar to dive deeper.
`);

traverse(COMMANDS_DIR);
console.log('Documentation generated successfully.');
