import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatPriceRange,
  fullAddress,
  normEventRow,
  pickGenre,
  pickImage,
  ticketStatusColor,
} from '../src/lib/normalizers.js';

test('pickImage prefers HD 16:9 images', () => {
  const images = [
    { url: 'https://img/small.jpg', width: 200, height: 200 },
    { url: 'https://img/hd-square.jpg', width: 1000, height: 1000 },
    { url: 'https://img/hd-wide.jpg', width: 1600, height: 900 },
  ];
  assert.equal(pickImage(images), 'https://img/hd-wide.jpg');
  assert.equal(pickImage([]), '');
});

test('pickGenre deduplicates segment, genre, and subGenre', () => {
  const classifications = [
    { segment: { name: 'Music' }, genre: { name: 'Pop' }, subGenre: { name: 'Pop' } },
  ];
  assert.equal(pickGenre(classifications), 'Music, Pop');
});

test('ticketStatusColor maps Ticketmaster status codes', () => {
  assert.equal(ticketStatusColor('onsale'), 'green');
  assert.equal(ticketStatusColor('offsale'), 'red');
  assert.equal(ticketStatusColor('cancelled'), 'black');
  assert.equal(ticketStatusColor('postponed'), 'orange');
  assert.equal(ticketStatusColor('unknown'), 'gray');
});

test('formatPriceRange handles min/max combinations', () => {
  assert.equal(formatPriceRange([{ min: 45, max: 199.5 }]), '$45.00 ~ $199.50');
  assert.equal(formatPriceRange([{ min: 30 }]), 'From $30.00');
  assert.equal(formatPriceRange([]), '');
});

test('fullAddress and normEventRow handle partial payloads cleanly', () => {
  const venue = {
    name: 'Crypto.com Arena',
    address: { line1: '1111 S Figueroa St' },
    city: { name: 'Los Angeles' },
    state: { stateCode: 'CA' },
    postalCode: '90015',
  };
  assert.equal(fullAddress(venue), 'Crypto.com Arena, 1111 S Figueroa St, Los Angeles, CA, 90015');

  const row = normEventRow({
    id: 'evt-1',
    name: 'Lakers vs. Warriors',
    dates: { start: { localDate: '2026-12-18' } },
    images: [{ url: 'https://img/a.jpg', width: 1200, height: 675 }],
    classifications: [{ segment: { name: 'Sports' }, genre: { name: 'Basketball' } }],
    _embedded: { venues: [venue] },
  });
  assert.deepEqual(row, {
    id: 'evt-1',
    name: 'Lakers vs. Warriors',
    dateLocal: '2026-12-18',
    imageUrl: 'https://img/a.jpg',
    genre: 'Sports, Basketball',
    venue: 'Crypto.com Arena',
  });
});
