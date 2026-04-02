import db from '../app/db.js';

export class SpecService {
    static async getAllSpec() {
        const [result] = await db.query('SELECT * FROM spesifications');

        return { data: result, success: true, message: 'Successfully obtained specifications data' };
    }

    static async createNewSpec(newSpecData) {
        const { name, tag_name, unit, description } = newSpecData;
        const [isExist] = await db.query('SELECT * FROM spesifications WHERE tag_name = ? LIMIT 1', [tag_name]);

        if (isExist.length > 0) {
            return { data: isExist[0], success: false, message: `A spec with tag_name ${tag_name} already exists! Please create one with a different tag_name.` };
        }

        await db.query('INSERT INTO spesifications (name, tag_name, unit, description) VALUES (?, ?, ?, ?)', [name, tag_name, unit, description]);
        const [row] = await db.query('SELECT * FROM spesifications WHERE tag_name = ? LIMIT 1', [tag_name]);

        return { data: row[0], success: true, message: 'Successfully added spec data' };
    }

    static async updateSpec(newSpecData) {
        const { id, name, tag_name, unit, description } = newSpecData;
        const [isExist] = await db.query('SELECT * FROM spesifications WHERE tag_name = ? AND id != ?', [tag_name, id]);

        if (isExist.length > 0) {
            return { data: isExist[0], success: false, message: `A spec with tag_name ${tag_name} already exists! Please create one with a different tag_name.` };
        }

        await db.query('UPDATE spesifications SET name = ?, tag_name = ?, unit = ?, description = ? WHERE id = ?', [name, tag_name, unit, description, id]);
        const [row] = await db.query('SELECT * FROM spesifications WHERE id = ? LIMIT 1', [id]);

        return { data: row[0], success: true, message: 'Successfully updated data spec' };
    }

    static async deleteSpec(specId) {
        const [isExist] = await db.query('SELECT * FROM spesifications WHERE id = ?', [specId]);

        if (isExist.length > 0) {
            await db.query('DELETE FROM spesifications WHERE id = ?', [specId]);

            return { data: isExist[0], success: true, message: 'Successfully deleted spec data' };
        }

        return { data: null, success: true, message: 'Spec data not found' };
    }
}
