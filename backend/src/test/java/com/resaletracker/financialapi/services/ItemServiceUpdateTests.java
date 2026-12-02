package com.resaletracker.financialapi.services;

import com.resaletracker.financialapi.dtos.item.ItemUpdateDTO;
import com.resaletracker.financialapi.entities.Category;
import com.resaletracker.financialapi.entities.Item;
import com.resaletracker.financialapi.entities.ItemStatus;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.repositories.ItemRepository;
import com.resaletracker.financialapi.services.exceptions.BusinessException;
import com.resaletracker.financialapi.services.exceptions.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ItemServiceUpdateTests {

    @Mock
    private ItemRepository itemRepository;
    @Mock
    private AuthService authService;
    @Mock
    private BalanceService balanceService;
    @InjectMocks
    private ItemService itemService;

    private User user;
    private Item item;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(7L);
        Category category = new Category();
        category.setId(3L);
        category.setUser(user);
        item = new Item();
        item.setId(11L);
        item.setName("Item");
        item.setBuyPrice(new BigDecimal("10.00"));
        item.setBuyDate(LocalDate.of(2026, 1, 10));
        item.setStatus(ItemStatus.SOLD);
        item.setSellPrice(new BigDecimal("20.00"));
        item.setSellDate(LocalDate.of(2026, 1, 20));
        item.setCategory(category);

        when(authService.getAuthenticatedUser()).thenReturn(user);
        lenient().when(itemRepository.findById(11L)).thenReturn(Optional.of(item));
    }

    @Test
    void rejectsChangingPurchaseDatePastExistingSaleDateWithoutMutatingItem() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setBuyDate(LocalDate.of(2026, 1, 25));

        assertThrows(BusinessException.class, () -> itemService.updateItem(11L, update));
        assertEquals(LocalDate.of(2026, 1, 10), item.getBuyDate());
        assertEquals(LocalDate.of(2026, 1, 20), item.getSellDate());
    }

    @Test
    void rejectsTransitionToSoldWithoutSalePriceAndDate() {
        item.setStatus(ItemStatus.AVAILABLE);
        item.setSellPrice(null);
        item.setSellDate(null);
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setStatus(ItemStatus.SOLD);

        assertThrows(BusinessException.class, () -> itemService.updateItem(11L, update));
        assertEquals(ItemStatus.AVAILABLE, item.getStatus());
    }

    @Test
    void rejectsTransitionToSoldWithoutSaleDate() {
        item.setStatus(ItemStatus.AVAILABLE);
        item.setSellPrice(null);
        item.setSellDate(null);
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setStatus(ItemStatus.SOLD);
        update.setSellPrice(new BigDecimal("25.00"));

        assertThrows(BusinessException.class, () -> itemService.updateItem(11L, update));
        assertEquals(ItemStatus.AVAILABLE, item.getStatus());
    }

    @Test
    void rejectsTransitionToSoldWithoutSalePrice() {
        item.setStatus(ItemStatus.AVAILABLE);
        item.setSellPrice(null);
        item.setSellDate(null);
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setStatus(ItemStatus.SOLD);
        update.setSellDate(LocalDate.of(2026, 1, 25));

        assertThrows(BusinessException.class, () -> itemService.updateItem(11L, update));
        assertEquals(ItemStatus.AVAILABLE, item.getStatus());
    }

    @Test
    void rejectsSaleDateBeforeUpdatedPurchaseDate() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setBuyDate(LocalDate.of(2026, 1, 20));
        update.setSellDate(LocalDate.of(2026, 1, 19));
        update.setSellPrice(new BigDecimal("30.00"));

        assertThrows(BusinessException.class, () -> itemService.updateItem(11L, update));
        assertEquals(LocalDate.of(2026, 1, 10), item.getBuyDate());
        assertEquals(LocalDate.of(2026, 1, 20), item.getSellDate());
    }

    @Test
    void acceptsConsistentSaleUsingUpdatedPurchaseAndSaleDates() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setBuyDate(LocalDate.of(2026, 1, 15));
        update.setSellDate(LocalDate.of(2026, 1, 25));
        update.setSellPrice(new BigDecimal("30.00"));
        update.setStatus(ItemStatus.SOLD);

        itemService.updateItem(11L, update);

        assertEquals(LocalDate.of(2026, 1, 15), item.getBuyDate());
        assertEquals(LocalDate.of(2026, 1, 25), item.getSellDate());
        assertEquals(new BigDecimal("30.00"), item.getSellPrice());
        verify(balanceService).recalculateItemMetrics(item);
    }

    @Test
    void preservesExistingValidSaleWhenUpdatingAnUnrelatedField() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setName("Updated name");

        itemService.updateItem(11L, update);

        assertEquals("Updated name", item.getName());
        assertEquals(ItemStatus.SOLD, item.getStatus());
        verify(balanceService).recalculateItemMetrics(item);
    }

    @Test
    void returningToAvailableClearsSaleValues() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setStatus(ItemStatus.AVAILABLE);

        itemService.updateItem(11L, update);

        assertEquals(ItemStatus.AVAILABLE, item.getStatus());
        assertNull(item.getSellPrice());
        assertNull(item.getSellDate());
        assertNull(item.getProfit());
        assertNull(item.getMargin());
    }

    @Test
    void rejectsItemOwnedByAnotherUserWithoutChangingIt() {
        User otherUser = new User();
        otherUser.setId(8L);
        item.getCategory().setUser(otherUser);

        assertThrows(
                ResourceNotFoundException.class,
                () -> itemService.updateItem(11L, new ItemUpdateDTO())
        );
        assertEquals("Item", item.getName());
    }

    @Test
    void rejectsUnknownItem() {
        when(itemRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> itemService.updateItem(99L, new ItemUpdateDTO())
        );
    }
}
