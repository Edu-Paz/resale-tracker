import { tw } from '../tailwindClasses.js'
import { useState } from "react";
import { routes } from "../routes/appRoutes";
import { ApiError, login, register } from "../services/api";
import { validateVisibleText } from "../utils/formValidation";
import AppLink from "./AppLink";

function getErrorMessage(error, isLogin) {
    if (error instanceof ApiError) {
        if (isLogin && (error.status === 400 || error.status === 401 || error.status === 403))
            return "Usuário ou senha inválidos.";
        if (error.status === 404) return "Serviço de autenticação não encontrado.";
        if (error.status >= 500) return "O servidor está indisponível no momento.";
        return error.message;
    }

    return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
}

function setValidationMessage(event) {
    const input = event.currentTarget;

    if (input.validity.valueMissing) {
        input.setCustomValidity("Este campo é obrigatório.");
    } else if (input.validity.tooShort) {
        input.setCustomValidity(
            `Digite pelo menos ${input.minLength} caracteres.`,
        );
    } else if (input.validity.tooLong) {
        input.setCustomValidity(
            `Digite no máximo ${input.maxLength} caracteres.`,
        );
    } else {
        input.setCustomValidity("");
    }
}

function AuthForm({ type, onNavigate, onAuthSuccess, sessionExpired = false }) {
    const isLogin = type === "login";
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [passwordMismatch, setPasswordMismatch] = useState(false);

    function handlePasswordInput(event) {
        const form = event.currentTarget.form;
        const passwordsAreDifferent =
            form.password.value !== form.passwordConfirmation.value;

        setPasswordMismatch(passwordsAreDifferent);
        if (!passwordsAreDifferent) setErrorMessage("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSubmitting) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const username = formData.get("username").trim();
        const password = formData.get("password");
        const passwordConfirmation = formData.get("passwordConfirmation");

        setErrorMessage("");
        setSuccessMessage("");

        const usernameError = validateVisibleText(username, "um nome de usuário");
        if (usernameError) {
            setErrorMessage(usernameError);
            return;
        }
        if (!isLogin && (username.length < 3 || username.length > 20)) {
            setErrorMessage("O nome de usuário deve ter entre 3 e 20 caracteres.");
            return;
        }
        if (validateVisibleText(password, "uma senha")) {
            setErrorMessage("Informe uma senha com pelo menos um caractere visível.");
            return;
        }
        if (!isLogin && password.length < 12) {
            setErrorMessage("A senha deve ter pelo menos 12 caracteres.");
            return;
        }
        if (!isLogin && validateVisibleText(passwordConfirmation, "a confirmação da senha")) {
            setErrorMessage("Informe a confirmação da senha.");
            return;
        }
        if (!isLogin && password !== passwordConfirmation) {
            setPasswordMismatch(true);
            setErrorMessage("As senhas precisam ser iguais.");
            return;
        }

        setPasswordMismatch(false);

        setIsSubmitting(true);
        try {
            if (isLogin) {
                const response = await login({ username, password });
                onAuthSuccess(response.token);
            } else {
                await register({ username, password, passwordConfirmation });
                setSuccessMessage(
                    "Conta criada. Agora você já pode acessar sua conta.",
                );
                form.reset();
            }
        } catch (error) {
            setErrorMessage(getErrorMessage(error, isLogin));
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <>
            <form className={tw("auth-form")} onSubmit={handleSubmit} noValidate>
                {sessionExpired && (
                    <p className={tw("form-message")} role="status">
                        Sua sessão expirou. Entre novamente para continuar.
                    </p>
                )}
                <label>
                    Nome de usuário
                    <input
                        type="text"
                        name="username"
                        placeholder="Usuario"
                        minLength="3"
                        maxLength="20"
                        required
                        onInvalid={setValidationMessage}
                        onInput={setValidationMessage}
                    />
                </label>
                <label>
                    Senha
                    <input
                        type="password"
                        name="password"
                        placeholder={isLogin ? "Sua senha" : "Mínimo 12 caracteres"}
                        minLength={isLogin ? undefined : "12"}
                        required
                        aria-invalid={!isLogin && passwordMismatch}
                        className={tw(!isLogin && passwordMismatch && 'input-error')}
                        onInvalid={setValidationMessage}
                        onInput={(event) => {
                            setValidationMessage(event);
                            handlePasswordInput(event);
                        }}
                    />
                </label>
                {!isLogin && (
                    <label>
                        Confirme sua senha
                        <input
                            type="password"
                            name="passwordConfirmation"
                            placeholder="Repita sua senha"
                            minLength="12"
                            required
                            aria-invalid={passwordMismatch}
                            className={tw(passwordMismatch && 'input-error')}
                            onInvalid={setValidationMessage}
                            onInput={(event) => {
                                setValidationMessage(event);
                                handlePasswordInput(event);
                            }}
                        />
                    </label>
                )}
                {errorMessage && (
                    <p className={tw("form-message form-error")} role="alert">
                        {errorMessage}
                    </p>
                )}
                {successMessage && (
                    <p className={tw("form-message form-success")} role="status">
                        {successMessage}
                    </p>
                )}
                <button className={tw("cta-button form-submit")} type="submit" disabled={isSubmitting}>
                    {isSubmitting
                        ? "Enviando..."
                        : isLogin
                          ? "Entrar"
                          : "Criar minha conta"}
                </button>
            </form>

            <p className={tw("auth-switch")}>
                {isLogin ? "Ainda não tem uma conta?" : "Já tem uma conta?"}{" "}
                <AppLink
                    href={isLogin ? routes.register : routes.login}
                    onNavigate={onNavigate}>
                    {isLogin ? "Criar conta" : "Acessar minha conta"}
                </AppLink>
            </p>
        </>
    );
}

export default AuthForm;
