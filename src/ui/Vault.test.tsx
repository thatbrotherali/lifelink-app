import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, expect, it } from 'vitest';
import { vault } from '@/core/vault';
import { VaultGate } from './Vault';

afterEach(cleanup);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('VaultGate shows its content only after a passcode is set, and again after unlocking', async () => {
  render(<VaultGate><p>private page</p></VaultGate>);
  expect(screen.queryByText('private page')).toBeNull();
  press('Set a passcode');
  type('Passcode', 'one two three');
  type('Type it again', 'one two');
  press('Set a passcode');
  expect(screen.getByText(/two passcodes are different/)).toBeTruthy();
  type('Type it again', 'one two three');
  press('Set a passcode');
  expect(screen.getByText(/Tick the box/)).toBeTruthy();
  fireEvent.click(screen.getByLabelText('I understand that nobody can recover it'));
  press('Set a passcode');
  expect(await screen.findByText('private page')).toBeTruthy();

  act(() => vault.lock());
  expect(screen.queryByText('private page')).toBeNull();
  type('Passcode', 'wrong passcode');
  press('Unlock');
  expect(await screen.findByText(/That passcode is not right/)).toBeTruthy();
  type('Passcode', 'one two three');
  press('Unlock');
  expect(await screen.findByText('private page')).toBeTruthy();
});

it('says what waits behind it, and lets a first passcode be chosen at once', async () => {
  render(<VaultGate waiting={{ unset: 'Your 3 hours are safe. Choose a passcode', locked: 'Your 3 hours are safe' }}><p>private page</p></VaultGate>);
  expect(screen.getByRole('heading', { name: 'Your 3 hours are safe. Choose a passcode' })).toBeTruthy();
  type('Passcode', 'one two three');
  type('Type it again', 'one two three');
  fireEvent.click(screen.getByLabelText('I understand that nobody can recover it'));
  press('Set a passcode');
  expect(await screen.findByText('private page')).toBeTruthy();
  act(() => vault.lock());
  expect(screen.getByRole('heading', { name: 'Your 3 hours are safe' })).toBeTruthy();
});
