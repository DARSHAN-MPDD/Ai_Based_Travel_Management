const { pool } = require('../config/database');

// GET destination images
const getDestinationImages = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid destination ID'
      });
    }

    const [destination] = await pool.execute(
      'SELECT id, name, slug, gallery_count FROM destinations WHERE id = ? AND is_active = TRUE',
      [id]
    );

    if (destination.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destination not found'
      });
    }

    const [images] = await pool.execute(
      `SELECT id, destination_id, image_path, image_alt, display_order,
              source_url, photographer, license_name, license_url, attribution_text,
              date_accessed, is_cover, image_type, width, height,
              file_size, mime_type
       FROM destination_images
       WHERE destination_id = ?
       ORDER BY is_cover DESC, display_order ASC`,
      [id]
    );

    return res.json({
      success: true,
      message: 'Destination images retrieved successfully',
      data: {
        destination: destination[0],
        images: images.map(img => ({
          ...img,
          image_url: img.image_path,
          alt_text: img.image_alt,
          thumbnail_url: img.image_path
        }))
      }
    });

  } catch (error) {
    console.error('Get destination images error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve destination images'
    });
  }
};

// GET package images
const getPackageImages = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid package ID'
      });
    }

    const [pkg] = await pool.execute(
      'SELECT id, name, gallery_count FROM travel_packages WHERE id = ? AND is_active = TRUE',
      [id]
    );

    if (pkg.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Package not found'
      });
    }

    const [images] = await pool.execute(
      `SELECT id, package_id, image_path, image_alt, display_order,
              source_url, photographer, license_name, license_url, attribution_text,
              date_accessed, is_cover, image_type, width, height,
              file_size, mime_type
       FROM package_images
       WHERE package_id = ?
       ORDER BY is_cover DESC, display_order ASC`,
      [id]
    );

    return res.json({
      success: true,
      message: 'Package images retrieved successfully',
      data: {
        package: pkg[0],
        images: images.map(img => ({
          ...img,
          image_url: img.image_path,
          alt_text: img.image_alt,
          thumbnail_url: img.image_path
        }))
      }
    });

  } catch (error) {
    console.error('Get package images error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve package images'
    });
  }
};

module.exports = {
  getDestinationImages,
  getPackageImages
};