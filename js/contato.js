import { salvarMensagem } from './storage.js';
import { validarNome, validarEmail, validarMensagem } from './utils.js';
import { exibirErros } from './ui.js';

const formulario = document.querySelector('.form-contato');

if (formulario) {
    const campoNome = formulario.querySelector('#nome');
    const campoEmail = formulario.querySelector('#email');
    const campoMensagem = formulario.querySelector('#mensagem');
    const retorno = formulario.querySelector('#retorno-contato');

    formulario.addEventListener('submit', function (evento) {
        evento.preventDefault();
        retorno.textContent = '';

        const temErro = exibirErros([
            [campoNome, formulario.querySelector('#erro-nome'), validarNome(campoNome.value)],
            [campoEmail, formulario.querySelector('#erro-email'), validarEmail(campoEmail.value, [])],
            [campoMensagem, formulario.querySelector('#erro-mensagem'), validarMensagem(campoMensagem.value)]
        ]);

        if (temErro) {
            return;
        }

        salvarMensagem({
            nome: campoNome.value.trim(),
            email: campoEmail.value.trim().toLowerCase(),
            texto: campoMensagem.value.trim()
        });

        formulario.reset();
        retorno.textContent = 'Mensagem enviada com sucesso! Responderemos em breve.';
    });
}
