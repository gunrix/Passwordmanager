export const parseCSV = (csvText) => {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]+/g, ''));
    const items = [];

    const findCol = (possibleNames) => {
        return headers.findIndex(h => possibleNames.some(name => h.includes(name)));
    };

    const mapField = (row, indices) => {
        for (const idx of indices) {
            if (idx !== -1 && row[idx]) {
                const val = row[idx].trim().replace(/^['"]+|['"]+$/g, '');
                if (val) return val;
            }
        }
        return '';
    };

    const idxName = findCol(['name', 'title', 'account', 'service']);
    const idxUser = findCol(['user', 'email', 'login']);
    const idxPass = findCol(['pass', 'pword', 'secret']);
    const idxUrl = findCol(['url', 'site', 'link', 'web']);
    const idxNote = findCol(['note', 'comment', 'extra']);
    const idxGAuth = findCol(['totp', 'otp', 'authenticator']);

    for (let i = 1; i < lines.length; i++) {
        const row = lines[i].split(',').map(c => c.trim());

        if (row.length < headers.length * 0.5) continue;

        const name = mapField(row, [idxName]) || 'Imported Item';
        const username = mapField(row, [idxUser]);
        const password = mapField(row, [idxPass]);
        const url = mapField(row, [idxUrl]);
        const notes = mapField(row, [idxNote]);
        const totp = mapField(row, [idxGAuth]);

        items.push({
            type: 'login',
            name,
            secure_data: {
                username,
                password,
                url,
                totp_secret: totp,
                notes,
                custom_fields: []
            }
        });
    }

    return items;
};
