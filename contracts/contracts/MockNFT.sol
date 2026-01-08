// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MockNFT is ERC721, ERC721Enumerable, Ownable {
    uint256 private _nextTokenId;
    string private _baseTokenURI;

    uint256 public constant MAX_SUPPLY = 10000;

    uint256 public mintPrice = 0.01 ether;

    error MaxSupplyReached();
    error InsufficientPayment();
    error WithdrawalFailed();

    constructor(address initialOwner)
        ERC721("Mock Staking NFT", "MNFT")
        Ownable(initialOwner)
    {
        _baseTokenURI = "ipfs://QmExample/";
    }

    function mint() external payable returns (uint256) {
        if (_nextTokenId >= MAX_SUPPLY) revert MaxSupplyReached();
        if (msg.value < mintPrice) revert InsufficientPayment();

        uint256 tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);

        return tokenId;
    }

    function mintBatch(uint256 quantity) external payable returns (uint256[] memory) {
        if (_nextTokenId + quantity > MAX_SUPPLY) revert MaxSupplyReached();
        if (msg.value < mintPrice * quantity) revert InsufficientPayment();

        uint256[] memory tokenIds = new uint256[](quantity);

        for (uint256 i = 0; i < quantity; i++) {
            uint256 tokenId = _nextTokenId++;
            _safeMint(msg.sender, tokenId);
            tokenIds[i] = tokenId;
        }

        return tokenIds;
    }

    function mintForTesting(address to, uint256 quantity) external onlyOwner {
        if (_nextTokenId + quantity > MAX_SUPPLY) revert MaxSupplyReached();

        for (uint256 i = 0; i < quantity; i++) {
            _safeMint(to, _nextTokenId++);
        }
    }

    function setMintPrice(uint256 newPrice) external onlyOwner {
        mintPrice = newPrice;
    }

    function setBaseURI(string memory newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
    }

    function withdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        (bool success, ) = payable(owner()).call{value: balance}("");
        if (!success) revert WithdrawalFailed();
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }


    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721, ERC721Enumerable)
        returns (address)
    {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value)
        internal
        override(ERC721, ERC721Enumerable)
    {
        super._increaseBalance(account, value);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Enumerable)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
