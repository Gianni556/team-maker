import { HttpError } from './group-store.js';

const NAME_REGEX = /^[a-zA-Z0-9äöüÄÖÜß ]+$/;

export function validateName(name, field = 'name') {
    if (typeof name !== 'string' || !NAME_REGEX.test(name.trim())) {
        throw new HttpError(400, `Field '${field}' is required. Only letters, numbers and spaces are allowed.`);
    }
    return name.trim();
}

export function validateSkill(value, field) {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1 || number > 10) {
        throw new HttpError(400, `Field '${field}' has to be a number between 1 and 10.`);
    }
    return number;
}

export function findIndex(list, id, what) {
    const index = list.findIndex(entry => entry.id === id);
    if (index === -1) {
        throw new HttpError(404, `${what} '${id}' not found.`);
    }
    return index;
}

export function buildPlayer(body, id) {
    const photo = body.photo ?? null;
    if (photo !== null && (typeof photo !== 'string' || !photo.startsWith('data:image/'))) {
        throw new HttpError(400, `Field 'photo' has to be a image data url.`);
    }

    return {
        id,
        name: validateName(body.name),
        skills: {
            offense: validateSkill(body.skills?.offense, 'skills.offense'),
            defense: validateSkill(body.skills?.defense, 'skills.defense')
        },
        goalkeeperOnly: Boolean(body.goalkeeperOnly),
        photo
    };
}
