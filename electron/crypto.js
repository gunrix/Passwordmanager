const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

function deriveKey(password, salt) {
    const pBuf = Buffer.isBuffer(password) ? password : Buffer.from(password);
    const sBuf = Buffer.isBuffer(salt) ? salt : Buffer.from(salt);

    return crypto.scryptSync(pBuf, sBuf, 32, {
        N: 131072,
        r: 8,
        p: 1,
        maxmem: 128 * 1024 * 1024 * 2
    });
}

function zeroBuffer(buf) {
    if (buf && Buffer.isBuffer(buf)) {
        buf.fill(0);
    }
}

function encrypt(data, key) {
    if (!data || !key) return null;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const inputEncoding = Buffer.isBuffer(data) ? undefined : 'utf8';
    let encrypted = cipher.update(data, inputEncoding, 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

function decrypt(cipherText, key, returnBuffer = false) {
    if (!cipherText || !key) return null;
    try {
        const [ivHex, authTagHex, encrypted] = cipherText.split(':');
        const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
        decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

        if (returnBuffer) {
            let decrypted = decipher.update(encrypted, 'hex');
            decrypted = Buffer.concat([decrypted, decipher.final()]);
            return decrypted;
        } else {
            let decrypted = decipher.update(encrypted, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            return decrypted;
        }
    } catch (e) {
        return null;
    }
}

module.exports = { deriveKey, encrypt, decrypt, zeroBuffer };
