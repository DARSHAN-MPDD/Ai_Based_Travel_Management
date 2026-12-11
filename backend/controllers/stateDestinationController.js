const { pool } = require('../config/database');

const getState = async (req, res) => {
  try {
    const slug = req.params.slug;
    const [rows] = await pool.execute('SELECT * FROM states WHERE slug=?', [slug]);
    if (!rows.length) return res.status(404).json({ success:false, message:'State not found' });
    res.json({ success:true, data: rows[0] });
  } catch (e) { res.status(500).json({ success:false, message:'Failed' }); }
};

const getStateDestinations = async (req, res) => {
  try {
    const slug = req.params.slug;
    const [states] = await pool.execute('SELECT id FROM states WHERE slug=?', [slug]);
    if (!states.length) return res.status(404).json({ success:false, message:'State not found' });
    const [rows] = await pool.execute('SELECT id,name,slug,district,category,short_description,latitude,longitude,cover_image FROM destinations WHERE state_id=? AND is_active=TRUE', [states[0].id]);
    res.json({ success:true, data: rows });
  } catch (e) { res.status(500).json({ success:false, message:'Failed' }); }
};

const getDestinationBySlug = async (req, res) => {
  try {
    const slug = req.params.slug;
    const [rows] = await pool.execute('SELECT d.*, s.slug AS state_slug, s.name AS state_name, s.type AS state_type FROM destinations d LEFT JOIN states s ON s.id=d.state_id WHERE d.slug=?', [slug]);
    if (!rows.length) return res.status(404).json({ success:false, message:'Destination not found' });
    res.json({ success:true, data: rows[0] });
  } catch (e) { res.status(500).json({ success:false, message:'Failed' }); }
};

const getDestinationImages = async (req, res) => {
  try {
    const slug = req.params.slug;
    const [dest] = await pool.execute('SELECT id FROM destinations WHERE slug=?', [slug]);
    if (!dest.length) return res.status(404).json({ success:false, message:'Destination not found' });
    const [imgs] = await pool.execute('SELECT * FROM destination_images WHERE destination_id=? ORDER BY display_order', [dest[0].id]);
    res.json({ success:true, data: imgs });
  } catch (e) { res.status(500).json({ success:false, message:'Failed' }); }
};

const getDestinationAttractions = async (req, res) => {
  try {
    const slug = req.params.slug;
    const [dest] = await pool.execute('SELECT id FROM destinations WHERE slug=?', [slug]);
    if (!dest.length) return res.status(404).json({ success:false, message:'Destination not found' });
    const [atts] = await pool.execute('SELECT * FROM attractions WHERE destination_id=?', [dest[0].id]);
    res.json({ success:true, data: atts });
  } catch (e) { res.status(500).json({ success:false, message:'Failed' }); }
};

const getAllDestinations = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT d.id,d.name,d.slug,d.district,d.category,d.short_description,d.cover_image,d.location,s.slug AS state_slug,s.name AS state_name,s.type AS state_type FROM destinations d LEFT JOIN states s ON s.id=d.state_id WHERE d.is_active=TRUE ORDER BY d.name');
    res.json({ success:true, data: rows });
  } catch (e) { console.error(e); res.status(500).json({ success:false, message:'Failed' }); }
};

const getStates = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM states ORDER BY name');
    res.json({ success:true, data: rows });
  } catch (e) { res.status(500).json({ success:false, message:'Failed' }); }
};

module.exports = { getStates, getState, getStateDestinations, getDestinationBySlug, getDestinationImages, getDestinationAttractions, getAllDestinations };
