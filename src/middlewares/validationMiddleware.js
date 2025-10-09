import { errorMessage } from '../utils/helpers.js';

const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error) {
    const errorDetails = error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
    }));
    
    return res.status(400).json(errorMessage('Validasyon hatası.', { errors: errorDetails }));
  }
};

export default validate;