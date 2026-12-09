// Fake test data only. A unique username is generated for every call,
// so tests never collide with each other or with earlier runs.

function uniqueUsername() {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `qa${time}${rand}`;
}

function newUser() {
  return {
    firstName: 'Test',
    lastName: 'User',
    street: '12 Fake Street',
    city: 'Lagos',
    state: 'LA',
    zipCode: '100001',
    phone: '08000000000',
    ssn: '123-45-6789',
    username: uniqueUsername(),
    password: 'Passw0rd!',
  };
}

const TRANSFER_AMOUNT = 25;

/** Turns "$1,234.50" or "-$10.00" into a number. */
function parseMoney(text) {
  return Number(text.replace(/[^0-9.-]/g, ''));
}

module.exports = { newUser, uniqueUsername, parseMoney, TRANSFER_AMOUNT };
