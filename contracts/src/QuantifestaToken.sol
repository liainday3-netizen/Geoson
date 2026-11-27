// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

/**
 * @title QuantifestaToken (QFT)
 * @notice Fixed-supply OpenZeppelin ERC-20 token on Base / Base Sepolia.
 * @dev Total supply (100,000,000 QFT) is minted strictly once in the constructor.
 *      There is NO mint function, NO owner privilege, NO pause, and NO fee-on-transfer.
 */
contract QuantifestaToken is ERC20, ERC20Burnable {
    uint256 public constant FIXED_TOTAL_SUPPLY = 100_000_000 * 10 ** 18;

    constructor(address initialHolder) ERC20("Quantifesta", "QFT") {
        require(initialHolder != address(0), "QuantifestaToken: zero initialHolder");
        _mint(initialHolder, FIXED_TOTAL_SUPPLY);
    }
}
