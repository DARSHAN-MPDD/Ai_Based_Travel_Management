const { pool } = require('../config/database');

const PAYMENT_METHOD_FIELDS = [
  'id', 'name', 'description', 'logo_url', 'is_active', 'created_at', 'updated_at'
];

const serializePaymentMethod = (row) => ({
  ...row,
  is_active: Boolean(row.is_active),
  status: row.is_active ? 'active' : 'inactive'
});

const buildPaymentMethodQuery = (query) => {
  const {
    page = 1,
    limit = 20,
    search,
    status = 'all'
  } = query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * limitNum;

  let whereClause = 'WHERE 1 = 1';
  const params = [];

  if (search) {
    whereClause += ' AND (name LIKE ? OR description LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }

  if (status === 'active') {
    whereClause += ' AND is_active = TRUE';
  } else if (status === 'inactive') {
    whereClause += ' AND is_active = FALSE';
  }

  return {
    whereClause,
    params,
    limit: limitNum,
    offset,
    page: pageNum
  };
};

// GET all payment methods
const getPaymentMethods = async (req, res) => {
  try {
    const {
      whereClause,
      params,
      limit,
      offset,
      page
    } = buildPaymentMethodQuery(req.query);

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM payment_methods
      ${whereClause}
    `;

    const [countResult] = await pool.execute(countQuery, params);
    const total = Number(countResult[0].total);
    const totalPages = Math.ceil(total / limit);

    const selectQuery = `
      SELECT ${PAYMENT_METHOD_FIELDS.join(', ')}
      FROM payment_methods
      ${whereClause}
      ORDER BY is_active DESC, name ASC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const [methods] = await pool.execute(selectQuery, params);

    return res.json({
      success: true,
      message: 'Payment methods retrieved successfully',
      data: methods.map(serializePaymentMethod),
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get payment methods error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve payment methods'
    });
  }
};

// GET payment method by ID
const getPaymentMethodById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method ID'
      });
    }

    const [methods] = await pool.execute(
      `SELECT ${PAYMENT_METHOD_FIELDS.join(', ')}
       FROM payment_methods
       WHERE id = ?`,
      [id]
    );

    if (methods.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }

    return res.json({
      success: true,
      message: 'Payment method retrieved successfully',
      data: serializePaymentMethod(methods[0])
    });
  } catch (error) {
    console.error('Get payment method by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve payment method'
    });
  }
};

// CREATE payment method
const createPaymentMethod = async (req, res) => {
  try {
    const { name, description, logo_url, is_active } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Payment method name is required'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO payment_methods (name, description, logo_url, is_active)
       VALUES (?, ?, ?, ?)`,
      [
        name.trim(),
        description?.trim() || null,
        logo_url?.trim() || null,
        is_active === undefined || is_active === null
          ? TRUE
          : Boolean(is_active)
      ]
    );

    const [newMethod] = await pool.execute(
      `SELECT ${PAYMENT_METHOD_FIELDS.join(', ')}
       FROM payment_methods
       WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Payment method created successfully',
      data: serializePaymentMethod(newMethod[0])
    });
  } catch (error) {
    console.error('Create payment method error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Payment method with this name already exists'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to create payment method'
    });
  }
};

// UPDATE payment method
const updatePaymentMethod = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method ID'
      });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM payment_methods WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }

    const allowedFields = ['name', 'description', 'logo_url', 'is_active'];
    const updates = [];
    const params = [];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);

        if (field === 'is_active') {
          params.push(Boolean(req.body[field]));
        } else if (field === 'description' || field === 'logo_url') {
          params.push(req.body[field]?.trim() || null);
        } else {
          params.push(req.body[field].trim());
        }
      }
    });

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    params.push(id);

    await pool.execute(
      `UPDATE payment_methods
       SET ${updates.join(', ')}
       WHERE id = ?`,
      params
    );

    const [updated] = await pool.execute(
      `SELECT ${PAYMENT_METHOD_FIELDS.join(', ')}
       FROM payment_methods
       WHERE id = ?`,
      [id]
    );

    return res.json({
      success: true,
      message: 'Payment method updated successfully',
      data: serializePaymentMethod(updated[0])
    });
  } catch (error) {
    console.error('Update payment method error:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Payment method with this name already exists'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to update payment method'
    });
  }
};

// DELETE payment method
const deletePaymentMethod = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method ID'
      });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM payment_methods WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }

    await pool.execute(
      'DELETE FROM payment_methods WHERE id = ?',
      [id]
    );

    return res.json({
      success: true,
      message: 'Payment method deleted successfully'
    });
  } catch (error) {
    console.error('Delete payment method error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete payment method'
    });
  }
};

module.exports = {
  getPaymentMethods,
  getPaymentMethodById,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod
};