// reducers/currentPage.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  currentPage: 'Inicio', // Inicia con un string vacío
};

const currentPageSlice = createSlice({
  name: 'currentPage',
  initialState,
  reducers: {
    setCurrentPage: (state, action) => {
      state.currentPage = action.payload; // Actualiza el valor del string
    },
  },
});

export const { setCurrentPage } = currentPageSlice.actions;
export default currentPageSlice.reducer;
