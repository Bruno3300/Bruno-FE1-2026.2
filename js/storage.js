
export function lerDados(chave, valorPadrao = null) {
    const dados = localStorage.getItem(chave);

    return dados === null ? valorPadrao : JSON.parse(dados);
}

export function salvarDados(chave, dados) {
    localStorage.setItem(chave, JSON.stringify(dados));
}

export function removerDados(chave) {
    localStorage.removeItem(chave);
}


// Clientes
export function carregarClientes() {
    return lerDados('clientes', []);
}

export function salvarClientes(cliente) {
    const clientes = carregarClientes();

    clientes.push(cliente);

    salvarDados('clientes', clientes);
}

export function buscarClientePorId(id) {
    return carregarClientes().find(cliente => cliente.id === id) || null;
}

export function atualizarCliente(clienteAtualizado) {
    const clientes = carregarClientes();

    const indice = clientes.findIndex(
        cliente => cliente.id === clienteAtualizado.id
    );

    if (indice === -1) {
        return false;
    }

    clientes[indice] = clienteAtualizado;

    salvarDados('clientes', clientes);

    return true;
}

export function removerCliente(id) {
    const clientes = carregarClientes();

    const novosClientes = clientes.filter(cliente => cliente.id !== id);

    if (novosClientes.length === clientes.length) {
        return false;
    }

    salvarDados('clientes', novosClientes);

    return true;
}


// Carrinhos
export function carregarCarrinho(id = 'visitante') {
    return lerDados('carrinhos', {})[id] || [];
}

export function salvarCarrinho(carrinho, id = 'visitante') {
    const carrinhos = lerDados('carrinhos', {});

    carrinhos[id] = carrinho;

    salvarDados('carrinhos', carrinhos);
}

export function removerCarrinho(id = 'visitante') {
    const carrinhos = lerDados('carrinhos', {});

    delete carrinhos[id];

    salvarDados('carrinhos', carrinhos);
}


// Pedidos
export function carregarPedidos() {
    return lerDados('pedidos', []);
}

export function gerarIdPedido() {
    const pedidos = carregarPedidos();

    let maiorNumero = 0;

    pedidos.forEach(pedido => {
        const numero = Number(pedido.id.replace('CP', ''));

        if (pedido.id.startsWith('CP') && numero > maiorNumero) {
            maiorNumero = numero;
        }
    });

    return 'CP' + String(maiorNumero + 1).padStart(3, '0');
}

export function salvarPedido(pedido) {
    const pedidos = carregarPedidos();

    pedido.id = gerarIdPedido();

    pedidos.push(pedido);

    salvarDados('pedidos', pedidos);

    return pedido;
}


// Estoque dos produtos
export function obterEstoqueProduto(produto) {
    const estoques = lerDados('estoqueProdutos', {});

    if (estoques[produto.id] !== undefined) {
        return Number(estoques[produto.id]);
    }

    return produto.estoque;
}


// Validar e dar baixa no estoque
export function validarEbaixarEstoque(itens, produtos) {
    const estoques = lerDados('estoqueProdutos', {});
    const indisponiveis = [];

    // Primeiro, verificar todos os produtos
    itens.forEach(item => {
        const produto = produtos.find(
            produto => produto.id === item.produtoId
        );

        let estoqueAtual = 0;

        if (produto) {
            estoqueAtual = obterEstoqueProduto(produto);
        }

        if (
            !produto ||
            item.quantidade <= 0 ||
            item.quantidade > estoqueAtual
        ) {
            indisponiveis.push({
                nome: produto ? produto.nome : item.nome,
                disponivel: estoqueAtual,
                solicitado: item.quantidade
            });
        }
    });

    // Se faltar algum produto, não descontar nenhum
    if (indisponiveis.length > 0) {
        return {
            sucesso: false,
            indisponiveis
        };
    }

    // Se todos estiverem disponíveis, dar baixa
    itens.forEach(item => {
        const produto = produtos.find(
            produto => produto.id === item.produtoId
        );

        const estoqueAtual = obterEstoqueProduto(produto);
        const novoEstoque = estoqueAtual - item.quantidade;

        estoques[produto.id] = novoEstoque;

        // Atualizar também o objeto do produto em memória
        produto.estoque = novoEstoque;
    });

    salvarDados('estoqueProdutos', estoques);

    return {
        sucesso: true,
        indisponiveis: []
    };
}
