import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import DownloadLinksAdmin from '../pages/admin/download-links'
import { AuthProvider } from '../context/AuthContext'
import { I18nProvider } from '../context/I18nContext'
import api from '../services/api'

jest.mock('../services/api')

describe('Download links admin autocomplete', ()=>{
  test('selecting suggestion populates contentId', async ()=>{
    api.get.mockImplementation((url)=>{
      if (url.startsWith('/admin/content-search')){
        return Promise.resolve({ data: [ { id: 42, title: 'Sample Content' } ] })
      }
      return Promise.resolve({ data: [] })
    })

    // set a dummy token in localStorage so AuthProvider initializes without error
    localStorage.setItem('token', 'dummy-token')
    const { container } = render(
      <AuthProvider>
        <I18nProvider>
          <DownloadLinksAdmin />
        </I18nProvider>
      </AuthProvider>
    )

    const input = screen.getByPlaceholderText(/Content ID or title/i)
    fireEvent.change(input, { target: { value: 'Sam' } })

    await waitFor(()=> expect(api.get).toHaveBeenCalled())
    // click the suggestion
    const suggestion = await screen.findByText(/Sample Content/)
    fireEvent.click(suggestion)

    // after click, the input value should be the id string
    expect(input.value).toBe('42')
  })
})
