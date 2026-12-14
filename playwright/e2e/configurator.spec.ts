import { test, expect } from '../support/fixtures'

test.describe('Configuração do Veículo', () => {
  test.beforeEach(async ({ app }) => {
    await app.configurator.open()
  })

  test('deve atualizar a imagem e manter o preço base ao trocar a cor do veículo', async ({ app }) => {
    await app.configurator.expectPrice('R$ 40.000,00')

    await app.configurator.selectColor('Midnight Black')
    await app.configurator.expectPrice('R$ 40.000,00')
    await app.configurator.expectCarImageSrc('/src/assets/midnight-black-aero-wheels.png')
  })

  test('deve atualizar o preço e a imagem ao alterar as rodas, e restaurar os valores padrão', async ({ app }) => {
    await app.configurator.expectPrice('R$ 40.000,00')

    await app.configurator.selectWheels(/Sport Wheels/)
    await app.configurator.expectPrice('R$ 42.000,00')
    await app.configurator.expectCarImageSrc('/src/assets/glacier-blue-sport-wheels.png')

    await app.configurator.selectWheels(/Aero Wheels/)
    await app.configurator.expectPrice('R$ 40.000,00')
    await app.configurator.expectCarImageSrc('/src/assets/glacier-blue-aero-wheels.png')
  })

  test('deve atualizar o preço ao marcar e desmarcar opcionais e persistir no checkout', async ({
    page,
    app,
  }) => {
    await app.configurator.expectPrice('R$ 40.000,00')
    await app.configurator.expectOptionalChecked('Precision Park', false)
    await app.configurator.expectOptionalChecked('Flux Capacitor', false)

    await app.configurator.toggleOptional('Precision Park')
    await app.configurator.expectOptionalChecked('Precision Park', true)
    await app.configurator.expectPrice('R$ 45.500,00')

    await app.configurator.toggleOptional('Flux Capacitor')
    await app.configurator.expectOptionalChecked('Flux Capacitor', true)
    await app.configurator.expectPrice('R$ 50.500,00')

    await app.configurator.toggleOptional('Precision Park')
    await app.configurator.toggleOptional('Flux Capacitor')
    await app.configurator.expectOptionalChecked('Precision Park', false)
    await app.configurator.expectOptionalChecked('Flux Capacitor', false)
    await app.configurator.expectPrice('R$ 40.000,00')

    await app.configurator.toggleOptional('Precision Park')
    await app.configurator.toggleOptional('Flux Capacitor')
    await app.configurator.expectPrice('R$ 50.500,00')

    await app.configurator.goToCheckout()
    await expect(page).toHaveURL(/\/order/)
    await expect(page.getByRole('heading', { name: 'Finalizar Pedido' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Resumo' })).toBeVisible()
    await expect(page.getByText('Precision Park')).toBeVisible()
    await expect(page.getByText('+ R$ 5.500,00')).toBeVisible()
    await expect(page.getByText('Flux Capacitor')).toBeVisible()
    await expect(page.getByText('+ R$ 5.000,00')).toBeVisible()
    await expect(page.getByTestId('summary-total-price')).toHaveText('R$ 50.500,00')
  })
})