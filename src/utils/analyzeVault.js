export const analyzeVault = (items) => {
    const report = {
        total: items.length,
        weak: [],
        old: [],
        reused: {},
        breached: []
    };

    const commonPasswords = ['123456', 'password', '12345678', 'qwerty'];
    const passwordMap = new Map();

    items.forEach(item => {
        const pass = item.secure_data?.password;
        if (!pass) return;

        if (pass.length < 8) {
            report.weak.push({ id: item.id, name: item.name });
        }

        if (passwordMap.has(pass)) {
            passwordMap.get(pass).push({ id: item.id, name: item.name });
        } else {
            passwordMap.set(pass, [{ id: item.id, name: item.name }]);
        }

        if (item.is_compromised || commonPasswords.includes(pass.toLowerCase())) {
            report.breached.push({ id: item.id, name: item.name });
        }

        const date = new Date(item.updated_at || item.created_at);
        const ageInMs = new Date() - date;
        const oneYearInMs = 365 * 24 * 60 * 60 * 1000;
        if (ageInMs > oneYearInMs) {
            report.old.push({ id: item.id, name: item.name, date });
        }
    });

    passwordMap.forEach((itemsList, pass) => {
        if (itemsList.length > 1) {
            report.reused[pass] = itemsList;
        }
    });

    return report;
};
