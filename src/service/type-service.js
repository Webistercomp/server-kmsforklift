import db from '../app/db.js';

export class TypeService {
    static async getAllTypes() {
        const [types] = await db.query(`SELECT * FROM types`);

        return { data: types, success: true, message: 'Successfully obtained type data' };
    }

    static async getAllTypesProductCount() {
        const [types] = await db.query(`
        SELECT t.id, t.name, COUNT(p.type_id) as total_products FROM types t LEFT JOIN products p ON t.id = p.type_id GROUP BY t.id ORDER BY t.name ASC
        `);

        return { data: types, success: true, message: 'Successfully obtained type data' };
    }

    static async createNewType(newType) {
        const [result] = await db.query(`INSERT INTO types (name) VALUES (?)`, [newType.toUpperCase()]);

        return { data: { new_type: result }, success: true, message: `Successfully added new TYPE: ${newType.toUpperCase()}` };
    }

    static async updateType({ typeId, newName }) {
        const [row] = await db.query('SELECT * FROM types WHERE id = ?', [typeId]);

        if (row.length > 0) {
            await db.query('UPDATE types SET name = ? WHERE id = ?', [newName, typeId]);
            const [newType] = await db.query('SELECT * FROM types WHERE id = ?', [typeId]);

            return { data: { updated_type: newType[0] }, success: true, message: `Successfully updated TYPE: ${newName.toUpperCase()}` };
        }

        return { data: null, success: false, message: `Type not found!` };
    }

    static async deleteType(typeId) {
        const [row] = await db.query('SELECT * FROM types WHERE id = ?', [typeId]);

        if (row.length > 0) {
            await db.query('DELETE FROM types WHERE id = ?', [typeId]);

            return { data: { deleted_type: row[0] }, success: true, message: `Successfully deleted TYPE: ${row[0].name}` };
        }

        return { data: null, success: false, message: `Type not found!` };
    }
}
