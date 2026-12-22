import test, { after } from 'node:test';
import assert from 'node:assert/strict';

const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function request(path) {
    const response = await fetch(`${baseUrl}${path}`);
    const body = await response.json();
    return { response, body };
}

async function post(path, payload) {
    const response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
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

test('sales reject invalid sessions and repeated seats', async () => {
    const invalidSession = await post('/vendas', {
        sessao: 'invalido',
        assentos: [1],
        comprador: 'Teste',
        valorTotal: 1
    });
    assert.equal(invalidSession.response.status, 400);

    const repeatedSeats = await post('/vendas', {
        sessao: '64c8b6f5a3d4e13b8a000001',
        assentos: [1, 1],
        comprador: 'Teste',
        valorTotal: 999
    });
    assert.equal(repeatedSeats.response.status, 400);
    assert.equal(repeatedSeats.body.error, 'Assentos repetidos');
});

test('sales search filters by buyer name', async () => {
    const { response, body } = await request('/vendas?busca=Lionel');

    assert.equal(response.status, 200);
    assert.ok(Array.isArray(body));
    assert.ok(body.every(venda => venda.comprador.toLowerCase().includes('lionel')));
});
