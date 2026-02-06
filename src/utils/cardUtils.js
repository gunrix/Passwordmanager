export const getCardNetwork = (number) => {
    if (!number) return 'CARD';
    const cleanNumber = number.replace(/\D/g, '');

    if (/^4/.test(cleanNumber)) return 'VISA';
    if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(cleanNumber)) return 'MASTERCARD';
    if (/^3[47]/.test(cleanNumber)) return 'AMEX';
    if (/^62/.test(cleanNumber)) return 'UNIONPAY';
    if (/^220[0-4]/.test(cleanNumber)) return 'MIR';
    if (/^6(?:011|5|4[4-9]|22(?:12[6-9]|1[3-9][0-9]|[2-8][0-9]{2}|9[01][0-9]|92[0-5]))/.test(cleanNumber)) return 'DISCOVER';
    if (/^(5018|5020|5038|6304|6759|6761|6763)/.test(cleanNumber)) return 'MAESTRO';
    if (/^3(?:0[0-5]|[68][0-9])/.test(cleanNumber)) return 'DINERS';
    if (/^(?:2131|1800|35[0-9]{3})/.test(cleanNumber)) return 'JCB';

    return 'CARD';
};
