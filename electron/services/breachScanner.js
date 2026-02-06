const crypto = require('crypto');

class BreachScanner {
    static async checkPassword(password) {
        try {
            const sha1 = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
            const prefix = sha1.substring(0, 5);
            const suffix = sha1.substring(5);

            const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
            if (!response.ok) throw new Error("HIBP API Error");

            const text = await response.text();

            const match = text.split('\n').find(line => line.startsWith(suffix));

            if (match) {
                return parseInt(match.split(':')[1], 10);
            }
            return 0;
        } catch (error) {
            console.error("Breach scan failed:", error);
            return 0;
        }
    }
}

module.exports = BreachScanner;
