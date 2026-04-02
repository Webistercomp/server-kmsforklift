import db from '../app/db.js';
import bcrypt from 'bcrypt';
import { sign } from '../utils/jwt.js';

export class AuthService {
    static async register({ email, password }) {
        const [isExist] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (isExist.length > 0) {
            return { success: false, message: `Email has been taken, use another email or login using ${email}` };
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const [insertUser] = await db.query('INSERT INTO users (email, password) VALUES (?, ?)', [email, hashedPassword]);

        return { data: { user_id: insertUser.user_id }, success: true, message: 'User registrastion successful' };
    }

    static async login({ email, password }) {
        const [result] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (result.length === 0) {
            return { success: false, message: 'Invalid credentials' };
        }

        const user = result[0];
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return { success: false, message: 'Invalid credentials' };
        }

        const token = sign({ user_id: user.user_id, role: user.role });

        return { data: { token, user_data: { user_id: user.user_id, role: user.role } }, success: true, message: 'Login successful' };
    }

    static async whoisme(req) {
        const { user } = req;
        const [result] = await db.query('SELECT user_id, email, role, created_at FROM users WHERE user_id = ?', [user.user_id]);

        return { data: { user: result[0] }, success: true, message: 'User info successfully retrieved' };
    }
}
