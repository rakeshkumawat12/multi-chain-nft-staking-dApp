// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract RewardToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 10**18; // 1 billion tokens

    mapping(address => bool) public authorizedMinters;

    event MinterAuthorized(address indexed minter);

    event MinterRevoked(address indexed minter);

    error UnauthorizedMinter();
    error MaxSupplyExceeded();
    error ZeroAddress();

    constructor(address initialOwner) ERC20("Staking Reward Token", "SRT") Ownable(initialOwner) {
        if (initialOwner == address(0)) revert ZeroAddress();
        _mint(initialOwner, 1_000_000 * 10**18); // 1 million tokens
    }

    function authorizeMinter(address minter) external onlyOwner {
        if (minter == address(0)) revert ZeroAddress();
        authorizedMinters[minter] = true;
        emit MinterAuthorized(minter);
    }

    function revokeMinter(address minter) external onlyOwner {
        authorizedMinters[minter] = false;
        emit MinterRevoked(minter);
    }

    function mint(address to, uint256 amount) external {
        if (!authorizedMinters[msg.sender]) revert UnauthorizedMinter();
        if (totalSupply() + amount > MAX_SUPPLY) revert MaxSupplyExceeded();

        _mint(to, amount);
    }

    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }
}
