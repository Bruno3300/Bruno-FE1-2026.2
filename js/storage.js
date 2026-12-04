// FUNÇÕES GERAIS DE ARMAZENAMENTO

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


// CLIENTES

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

    const novosClientes = clientes.filter(
        cliente => cliente.id !== id
    );

    if (novosClientes.length === clientes.length) {
        return false;
    }

    salvarDados('clientes', novosClientes);

    return true;
}


// CARRINHOS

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


// PEDIDOS

export function carregarPedidos() {
    return lerDados('pedidos', []);
}

export function gerarIdPedido() {
    const pedidos = carregarPedidos();

    let maiorNumero = 0;

    pedidos.forEach(pedido => {
        const numero = Number(
            String(pedido.id || '').replace('CP', '')
        );

        if (
            String(pedido.id || '').startsWith('CP') &&
            numero > maiorNumero
        ) {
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


// ATUALIZAR STATUS DE UM PEDIDO
// Ao cancelar, devolve os produtos ao estoque uma única vez.

export function atualizarStatusPedido(id, novoStatus, produtos) {
    const statusPermitidos = [
        'Aguardando pagamento',
        'Pago',
        'Enviado',
        'Entregue',
        'Cancelado'
    ];

    if (!statusPermitidos.includes(novoStatus)) {
        return {
            sucesso: false,
            mensagem: 'Status inválido.'
        };
    }

    const pedidos = carregarPedidos();

    const pedido = pedidos.find(item => item.id === id);

    if (!pedido) {
        return {
            sucesso: false,
            mensagem: 'Compra não encontrada.'
        };
    }

    // Impede reativar uma compra cancelada.
    if (
        pedido.status === 'Cancelado' &&
        novoStatus !== 'Cancelado'
    ) {
        return {
            sucesso: false,
            mensagem: 'Uma compra cancelada não pode ser reativada.'
        };
    }

    // Devolve os produtos ao estoque quando a compra é cancelada.
    if (
        novoStatus === 'Cancelado' &&
        pedido.status !== 'Cancelado'
    ) {
        const estoques = lerDados('estoqueProdutos', {});
        const devolucoes = {};

        // Primeiro, valida todos os itens.
        // Assim, nenhum estoque é alterado parcialmente.
        for (const item of pedido.itens || []) {
            const idProduto = item.id || item.produtoId;

            const produto = produtos.find(
                produto => produto.id === idProduto
            );

            const quantidade = Number(item.quantidade);

            if (
                !produto ||
                !Number.isInteger(quantidade) ||
                quantidade <= 0
            ) {
                return {
                    sucesso: false,
                    mensagem: `Não foi possível identificar corretamente o produto ${item.nome || idProduto}. O estoque não foi alterado.`
                };
            }

            devolucoes[idProduto] =
                (devolucoes[idProduto] || 0) + quantidade;
        }

        // Calcula os novos estoques.
        const novosEstoques = {};

        Object.keys(devolucoes).forEach(idProduto => {
            const produto = produtos.find(
                item => item.id === idProduto
            );

            const estoqueAtual = estoques[idProduto] !== undefined
                ? Number(estoques[idProduto])
                : Number(produto.estoque);

            novosEstoques[idProduto] =
                estoqueAtual + devolucoes[idProduto];
        });

        // Atualiza os estoques.
        Object.keys(novosEstoques).forEach(idProduto => {
            estoques[idProduto] = novosEstoques[idProduto];

            const produto = produtos.find(
                item => item.id === idProduto
            );

            produto.estoque = novosEstoques[idProduto];
        });

        salvarDados('estoqueProdutos', estoques);

        // Marca que os itens já foram devolvidos.
        pedido.estoqueDevolvido = true;
    }

    pedido.status = novoStatus;

    salvarDados('pedidos', pedidos);

    return {
        sucesso: true,
        pedido
    };
}


// ESTOQUE DOS PRODUTOS

export function obterEstoqueProduto(produto) {
    const estoques = lerDados('estoqueProdutos', {});

    if (estoques[produto.id] !== undefined) {
        return Number(estoques[produto.id]);
    }

    return produto.estoque;
}


// VALIDAR E DAR BAIXA NO ESTOQUE

export function validarEbaixarEstoque(itens, produtos) {
    const estoques = lerDados('estoqueProdutos', {});

    const indisponiveis = [];

    // Verifica se todos os produtos possuem estoque suficiente.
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
            !Number.isInteger(Number(item.quantidade)) ||
            Number(item.quantidade) <= 0 ||
            Number(item.quantidade) > estoqueAtual
        ) {
            indisponiveis.push({
                nome: produto ? produto.nome : item.nome,
                disponivel: estoqueAtual,
                solicitado: item.quantidade
            });
        }
    });

    // Se algum produto estiver indisponível, não altera o estoque.
    if (indisponiveis.length > 0) {
        return {
            sucesso: false,
            indisponiveis
        };
    }

    // Todos os produtos estão disponíveis. Realiza a baixa.
    itens.forEach(item => {
        const produto = produtos.find(
            produto => produto.id === item.produtoId
        );

        const estoqueAtual = obterEstoqueProduto(produto);

        const novoEstoque =
            estoqueAtual - Number(item.quantidade);

        estoques[produto.id] = novoEstoque;
        produto.estoque = novoEstoque;
    });

    salvarDados('estoqueProdutos', estoques);

    return {
        sucesso: true,
        indisponiveis: []
    };
}

// MENSAGENS DE CONTATO

export function carregarMensagens() {
    return lerDados('mensagensContato', []);
}

function gerarIdMensagem(mensagens) {
    let maiorNumero = 0;

    mensagens.forEach(mensagem => {
        const numero = Number(String(mensagem.id || '').replace('M', ''));

        if (numero > maiorNumero) {
            maiorNumero = numero;
        }
    });

    return 'M' + String(maiorNumero + 1).padStart(3, '0');
}

export function salvarMensagem(dados) {
    const mensagens = carregarMensagens();

    const mensagem = {
        id: gerarIdMensagem(mensagens),
        nome: dados.nome,
        email: dados.email,
        texto: dados.texto,
        dataHora: new Date().toISOString(),
        lida: false
    };

    mensagens.push(mensagem);
    salvarDados('mensagensContato', mensagens);

    return mensagem;
}

export function marcarMensagemLida(id) {
    const mensagens = carregarMensagens();
    const mensagem = mensagens.find(item => item.id === id);

    if (!mensagem) {
        return false;
    }

    mensagem.lida = true;
    salvarDados('mensagensContato', mensagens);

    return true;
}
