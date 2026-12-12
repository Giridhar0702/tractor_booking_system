const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// ----------------------------------------------------
// HELPERS
// ----------------------------------------------------

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, storedPassword) {
  if (!storedPassword) return false;
  if (storedPassword.startsWith('scrypt:')) {
    const [, salt, keyHex] = storedPassword.split(':');
    if (!salt || !keyHex) return false;
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const keyBuffer = Buffer.from(keyHex, 'hex');
    if (derivedKey.length !== keyBuffer.length) return false;
    return crypto.timingSafeEqual(derivedKey, keyBuffer);
  }
  return storedPassword === password;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

function cleanOptionalString(val) {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
}

const VALID_ROLES = ['FARMER', 'OWNER'];
const VALID_BOOKING_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED'];

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  address: true,
  city: true,
  state: true,
  zipCode: true
};

// ----------------------------------------------------
// HEALTH CHECK
// ----------------------------------------------------

app.get('/api/health', async (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ----------------------------------------------------
// AUTH & USER ROUTES
// ----------------------------------------------------

// POST: Register a new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, role = 'FARMER', phone, address, city, state, zipCode } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedName = String(name).trim();
    const normalizedRole = String(role).toUpperCase();

    if (!normalizedEmail.includes('@')) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    if (!VALID_ROLES.includes(normalizedRole)) {
      return res.status(400).json({ error: 'Role must be FARMER or OWNER' });
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
    });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashPassword(String(password)),
        name: trimmedName,
        role: normalizedRole,
        phone: cleanOptionalString(phone) ?? null,
        address: cleanOptionalString(address) ?? null,
        city: cleanOptionalString(city) ?? null,
        state: cleanOptionalString(state) ?? null,
        zipCode: cleanOptionalString(zipCode) ?? null
      }
    });

    res.status(201).json(sanitizeUser(user));
  } catch (error) {
    console.error('Error registering:', error);
    res.status(500).json({ error: 'Failed to register' });
  }
});

// POST: Login a user
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim();
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
    });

    if (!user || !verifyPassword(String(password), user.password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json(sanitizeUser(user));
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Failed to log in' });
  }
});

// GET: Fetch user profile + role-specific activity summary in a single call
app.get('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let summary = {};
    if (user.role === 'OWNER') {
      const [tractors, ownerBookings] = await Promise.all([
        prisma.tractor.findMany({
          where: { ownerId: id },
          select: { id: true, available: true }
        }),
        prisma.booking.findMany({
          where: { tractor: { ownerId: id } },
          select: { status: true, totalAmount: true }
        })
      ]);

      const pendingRequests = ownerBookings.filter(b => b.status.toUpperCase() === 'PENDING').length;
      const approvedBookings = ownerBookings.filter(b => ['APPROVED', 'ACCEPTED'].includes(b.status.toUpperCase())).length;
      const completedBookings = ownerBookings.filter(b => b.status.toUpperCase() === 'COMPLETED').length;
      const totalEarnings = ownerBookings
        .filter(b => ['APPROVED', 'ACCEPTED', 'COMPLETED'].includes(b.status.toUpperCase()))
        .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

      summary = {
        totalTractors: tractors.length,
        availableTractors: tractors.filter(t => t.available).length,
        totalBookings: ownerBookings.length,
        pendingRequests,
        approvedBookings,
        completedBookings,
        totalEarnings
      };
    } else {
      const renterBookings = await prisma.booking.findMany({
        where: { renterId: id },
        select: { status: true, totalAmount: true }
      });

      const pendingBookings = renterBookings.filter(b => b.status.toUpperCase() === 'PENDING').length;
      const approvedBookings = renterBookings.filter(b => ['APPROVED', 'ACCEPTED'].includes(b.status.toUpperCase())).length;
      const completedBookings = renterBookings.filter(b => b.status.toUpperCase() === 'COMPLETED').length;
      const totalSpent = renterBookings
        .filter(b => ['APPROVED', 'ACCEPTED', 'COMPLETED'].includes(b.status.toUpperCase()))
        .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

      summary = {
        totalBookings: renterBookings.length,
        pendingBookings,
        approvedBookings,
        completedBookings,
        totalSpent
      };
    }

    res.json({ ...sanitizeUser(user), summary });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// PATCH: Update user profile fields in PostgreSQL
app.patch('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, phone, address, city, state, zipCode } = req.body;
    const data = {};

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return res.status(400).json({ error: 'Name cannot be empty' });
      }
      data.name = trimmed;
    }

    if (role !== undefined) {
      const normalizedRole = String(role).toUpperCase();
      if (!VALID_ROLES.includes(normalizedRole)) {
        return res.status(400).json({ error: 'Role must be FARMER or OWNER' });
      }
      data.role = normalizedRole;
    }

    if (phone !== undefined) data.phone = cleanOptionalString(phone);
    if (address !== undefined) data.address = cleanOptionalString(address);
    if (city !== undefined) data.city = cleanOptionalString(city);
    if (state !== undefined) data.state = cleanOptionalString(state);
    if (zipCode !== undefined) data.zipCode = cleanOptionalString(zipCode);

    if (Object.keys(data).length === 0) {
      const existing = await prisma.user.findUnique({ where: { id } });
      if (!existing) return res.status(404).json({ error: 'User not found' });
      return res.json(sanitizeUser(existing));
    }

    const updated = await prisma.user.update({
      where: { id },
      data
    });

    res.json(sanitizeUser(updated));
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'User not found' });
    }
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user profile' });
  }
});

// PATCH: Change user password
app.patch('/api/users/:id/password', async (req, res) => {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!verifyPassword(String(currentPassword), user.password)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    await prisma.user.update({
      where: { id },
      data: { password: hashPassword(String(newPassword)) }
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// DELETE: Delete user account and associated data
app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    await prisma.$transaction([
      prisma.booking.deleteMany({ where: { renterId: id } }),
      prisma.booking.deleteMany({ where: { tractor: { ownerId: id } } }),
      prisma.tractor.deleteMany({ where: { ownerId: id } }),
      prisma.user.delete({ where: { id } })
    ]);

    res.json({ message: 'User account deleted' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user account' });
  }
});

// ----------------------------------------------------
// TRACTOR ROUTES
// ----------------------------------------------------

const tractorInclude = {
  owner: {
    select: publicUserSelect
  },
  bookings: {
    where: {
      status: { in: ['PENDING', 'APPROVED', 'ACCEPTED'] }
    },
    select: {
      id: true,
      date: true,
      status: true
    }
  },
  _count: {
    select: { bookings: true }
  }
};

// GET: Fetch all tractors (optionally filtered by ownerId, category, available)
app.get('/api/tractors', async (req, res) => {
  try {
    const { ownerId, category, available } = req.query;
    const where = {};

    if (ownerId) where.ownerId = String(ownerId);
    if (category && category !== 'all') where.category = String(category);
    if (available !== undefined) where.available = available === 'true';

    const tractors = await prisma.tractor.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: tractorInclude,
      orderBy: { createdAt: 'desc' }
    });
    res.json(tractors);
  } catch (error) {
    console.error('Error fetching tractors:', error);
    res.status(500).json({ error: 'Failed to fetch tractors' });
  }
});

// GET: Fetch single tractor by ID
app.get('/api/tractors/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const tractor = await prisma.tractor.findUnique({
      where: { id },
      include: tractorInclude
    });

    if (!tractor) {
      return res.status(404).json({ error: 'Tractor not found' });
    }
    res.json(tractor);
  } catch (error) {
    console.error('Error fetching tractor:', error);
    res.status(500).json({ error: 'Failed to fetch tractor' });
  }
});

// POST: Add a new tractor
app.post('/api/tractors', async (req, res) => {
  try {
    const { brand, hp, pricePerHour, location, description, category = 'General', ownerId } = req.body;

    if (!brand || !String(brand).trim()) {
      return res.status(400).json({ error: 'Tractor name/brand is required' });
    }
    if (!location || !String(location).trim()) {
      return res.status(400).json({ error: 'Location is required' });
    }
    if (!ownerId) {
      return res.status(400).json({ error: 'Owner ID is required' });
    }

    const parsedHp = Number(hp);
    const parsedPrice = Number(pricePerHour);
    if (!Number.isFinite(parsedHp) || parsedHp <= 0) {
      return res.status(400).json({ error: 'Horsepower (hp) must be a positive number' });
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ error: 'Price per hour must be a positive number' });
    }

    const newTractor = await prisma.tractor.create({
      data: {
        brand: String(brand).trim(),
        hp: Math.round(parsedHp),
        pricePerHour: parsedPrice,
        location: String(location).trim(),
        description: description ? String(description).trim() : null,
        category: String(category).trim() || 'General',
        ownerId: String(ownerId),
        available: true
      },
      include: tractorInclude
    });
    res.status(201).json(newTractor);
  } catch (error) {
    console.error('Error creating tractor:', error);
    res.status(500).json({ error: 'Failed to add tractor. Ensure the owner account exists.' });
  }
});

// PATCH: Update a tractor (availability and/or details)
app.patch('/api/tractors/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { brand, hp, pricePerHour, location, description, category, available } = req.body;
    const data = {};

    if (available !== undefined) {
      if (typeof available !== 'boolean') {
        return res.status(400).json({ error: "Field 'available' must be a boolean" });
      }
      data.available = available;
    }
    if (brand !== undefined) {
      const trimmed = String(brand).trim();
      if (!trimmed) return res.status(400).json({ error: 'Tractor name/brand cannot be empty' });
      data.brand = trimmed;
    }
    if (hp !== undefined) {
      const parsedHp = Number(hp);
      if (!Number.isFinite(parsedHp) || parsedHp <= 0) {
        return res.status(400).json({ error: 'Horsepower (hp) must be a positive number' });
      }
      data.hp = Math.round(parsedHp);
    }
    if (pricePerHour !== undefined) {
      const parsedPrice = Number(pricePerHour);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({ error: 'Price per hour must be a positive number' });
      }
      data.pricePerHour = parsedPrice;
    }
    if (location !== undefined) {
      const trimmed = String(location).trim();
      if (!trimmed) return res.status(400).json({ error: 'Location cannot be empty' });
      data.location = trimmed;
    }
    if (description !== undefined) {
      data.description = description ? String(description).trim() : null;
    }
    if (category !== undefined) {
      data.category = String(category).trim() || 'General';
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'No valid fields provided for update' });
    }

    const updatedTractor = await prisma.tractor.update({
      where: { id },
      data,
      include: tractorInclude
    });
    res.json(updatedTractor);
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Tractor not found' });
    }
    console.error('Error updating tractor:', error);
    res.status(500).json({ error: 'Failed to update tractor' });
  }
});

// DELETE: Delete a tractor and its bookings
app.delete('/api/tractors/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.$transaction([
      prisma.booking.deleteMany({ where: { tractorId: id } }),
      prisma.tractor.delete({ where: { id } })
    ]);

    res.json({ message: 'Tractor deleted' });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Tractor not found' });
    }
    console.error('Error deleting tractor:', error);
    res.status(500).json({ error: 'Failed to delete tractor' });
  }
});

// ----------------------------------------------------
// BOOKING ROUTES
// ----------------------------------------------------

const bookingInclude = {
  tractor: {
    include: {
      owner: {
        select: publicUserSelect
      }
    }
  },
  renter: {
    select: publicUserSelect
  }
};

// GET: Fetch bookings (filterable by renterId, ownerId, tractorId, status)
app.get('/api/bookings', async (req, res) => {
  try {
    const { renterId, ownerId, tractorId, status } = req.query;
    const where = {};

    if (renterId) where.renterId = String(renterId);
    if (ownerId) where.tractor = { ownerId: String(ownerId) };
    if (tractorId) where.tractorId = String(tractorId);
    if (status && status !== 'all') {
      const upper = String(status).toUpperCase();
      where.status = upper === 'APPROVED' ? { in: ['APPROVED', 'ACCEPTED'] } : upper;
    }

    const bookings = await prisma.booking.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      include: bookingInclude,
      orderBy: { createdAt: 'desc' }
    });

    res.json(bookings);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// POST: Create a new booking
app.post('/api/bookings', async (req, res) => {
  try {
    const { tractorId, renterId, date, duration, totalAmount, notes } = req.body;

    if (!tractorId || !renterId || !date) {
      return res.status(400).json({ error: 'Tractor, renter, and booking date are required' });
    }

    const parsedDuration = Number(duration);
    if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
      return res.status(400).json({ error: 'Duration must be a positive number of hours' });
    }

    const tractor = await prisma.tractor.findUnique({ where: { id: String(tractorId) } });
    if (!tractor) {
      return res.status(404).json({ error: 'Tractor not found' });
    }
    if (!tractor.available) {
      return res.status(400).json({ error: 'This tractor is currently marked unavailable' });
    }
    if (tractor.ownerId === String(renterId)) {
      return res.status(400).json({ error: 'Owners cannot book their own tractor' });
    }

    const existingBooking = await prisma.booking.findFirst({
      where: {
        tractorId: String(tractorId),
        date: String(date),
        status: { in: ['PENDING', 'APPROVED', 'ACCEPTED'] }
      }
    });

    if (existingBooking) {
      return res.status(400).json({ error: 'This tractor is already booked for that date.' });
    }

    const computedTotal =
      totalAmount !== undefined && Number.isFinite(Number(totalAmount)) && Number(totalAmount) > 0
        ? Number(totalAmount)
        : Math.round(parsedDuration * tractor.pricePerHour * 100) / 100;

    const booking = await prisma.booking.create({
      data: {
        date: String(date),
        duration: Math.round(parsedDuration),
        totalAmount: computedTotal,
        notes: notes ? String(notes).trim() : null,
        status: 'PENDING',
        tractorId: String(tractorId),
        renterId: String(renterId)
      },
      include: bookingInclude
    });

    res.status(201).json(booking);
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// PATCH: Update booking status (Approve, Reject, Cancel, Complete)
app.patch('/api/bookings/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Booking status is required' });
    }

    const rawUpper = String(status).toUpperCase();
    const normalizedStatus = rawUpper === 'ACCEPTED' ? 'APPROVED' : rawUpper;

    if (!VALID_BOOKING_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({
        error: `Invalid status. Allowed values: ${VALID_BOOKING_STATUSES.join(', ')}`
      });
    }

    const existing = await prisma.booking.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (normalizedStatus === 'APPROVED') {
      const conflict = await prisma.booking.findFirst({
        where: {
          id: { not: id },
          tractorId: existing.tractorId,
          date: existing.date,
          status: { in: ['APPROVED', 'ACCEPTED'] }
        }
      });
      if (conflict) {
        return res.status(400).json({
          error: 'Another booking for this tractor is already approved on that date'
        });
      }
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: { status: normalizedStatus },
      include: bookingInclude
    });

    res.json(updated);
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Booking not found' });
    }
    console.error('Error updating booking:', error);
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Backend server is running on http://localhost:${PORT}`);
  });
}

module.exports = { app, prisma };
