import test, { after } from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function request(path) {
    const response = await fetch(`${baseUrl}${path}`);
    const body = await response.json();
    return { response, body };
}

test('API health endpoint responds successfully', async () => {
    const { response, body } = await request('/');

    assert.equal(response.status, 200);
    assert.deepEqual(body, { msg: 'API Cinema Rodando!' });
});

for (const resource of ['filmes', 'salas', 'sessoes/search', 'vendas']) {
    test(`GET /${resource} responds with a JSON array`, async () => {
        const { response, body } = await request(`/${resource}`);

        assert.equal(response.status, 200);
        assert.ok(Array.isArray(body));
    });
}

test('invalid resource identifiers are rejected', async () => {
    const { response, body } = await request('/filmes/invalido');

    assert.equal(response.status, 400);
    assert.equal(body.error, 'ID inválido');
});

after(() => {
    process.exitCode = 0;
});
