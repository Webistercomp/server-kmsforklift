import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

export const sign = (payload) => {
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

    return token;
};

export const verify = (token) => {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded;
};
